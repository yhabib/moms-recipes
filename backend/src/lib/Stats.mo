import Array "mo:core/Array";
import Int "mo:core/Int";
import Iter "mo:core/Iter";
import List "mo:core/List";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Set "mo:core/Set";
import Text "mo:core/Text";
import Favourites "Favourites";
import Types "../types";

/// Pure logic behind the `getStats` query.
module {
  /// Maximum number of entries in `topTags` and `topFavourites`.
  public let maxTop = 10;

  func bump(counts : Map.Map<Text, Nat>, key : Text) {
    let n = switch (Map.get(counts, Text.compare, key)) { case (?n) n; case null 0 };
    Map.add(counts, Text.compare, key, n + 1);
  };

  func top<T>(items : [T], cmp : (T, T) -> Order.Order) : [T] {
    let sorted = Array.sort<T>(items, cmp);
    if (sorted.size() <= maxTop) sorted else Array.sliceToArray<T>(sorted, 0, maxTop);
  };

  /// Statistics over `placeholders` (placeholder and seed recipes) and `added`.
  public func compute(
    placeholders : [Types.Recipe],
    added : List.List<Types.Recipe>,
    favourites : Favourites.Store,
    addedAt : Map.Map<Text, Int>,
  ) : Types.RecipeStats {
    // All recipes in `listRecipes` order.
    let all = Array.concat<Types.Recipe>(placeholders, List.toArray(added));

    // Tags: recipes per tag.
    let tagCounts = Map.empty<Text, Nat>();
    for (r in all.values()) {
      let seen = Set.empty<Text>();
      for (t in r.tags.values()) {
        if (Set.contains(seen, Text.compare, t)) {} else {
          Set.add(seen, Text.compare, t);
          bump(tagCounts, t);
        };
      };
    };
    let tags = Array.map<(Text, Nat), Types.TagCount>(
      Iter.toArray<(Text, Nat)>(Map.entries(tagCounts)),
      func((tag, count)) = { tag; count },
    );
    let topTags = top<Types.TagCount>(
      tags,
      func(a, b) = switch (Nat.compare(b.count, a.count)) {
        case (#equal) Text.compare(a.tag, b.tag);
        case o o;
      },
    );

    // Favourites: principals per recipe id, then look up per existing recipe.
    let favCounts = Map.empty<Text, Nat>();
    for (ids in Map.values(favourites)) {
      for (id in Set.values(ids)) bump(favCounts, id);
    };
    let favs = List.empty<(Nat, Types.FavouriteCount)>();
    var index = 0;
    for (r in all.values()) {
      switch (Map.get(favCounts, Text.compare, r.id)) {
        case (?count) if (count > 0) List.add(favs, (index, { id = r.id; title = r.title; count }));
        case _ {};
      };
      index += 1;
    };
    let ranked = top<(Nat, Types.FavouriteCount)>(
      List.toArray(favs),
      func(a, b) = switch (Nat.compare(b.1.count, a.1.count)) {
        case (#equal) Nat.compare(a.0, b.0);
        case o o;
      },
    );
    let topFavourites = Array.map<(Nat, Types.FavouriteCount), Types.FavouriteCount>(ranked, func(_, f) = f);

    // Newest add time among recipes still in `added`.
    var newest : ?Int = null;
    for (r in List.values(added)) {
      switch (Map.get(addedAt, Text.compare, r.id)) {
        case (?t) newest := switch (newest) {
          case (?n) ?Int.max(n, t);
          case null ?t;
        };
        case null {};
      };
    };

    {
      totalRecipes = all.size();
      userRecipes = List.size(added);
      topTags;
      topFavourites;
      newestRecipeAt = newest;
    };
  };
};
