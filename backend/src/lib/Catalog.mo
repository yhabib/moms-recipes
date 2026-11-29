import Array "mo:core/Array";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Result "mo:core/Result";
import Favourites "Favourites";
import Pantry "Pantry";
import Recipes "Recipes";
import Search "Search";
import Types "../types";

/// Pure logic behind the public recipe queries. `recipes` is the full catalog in
/// `listRecipes` order: placeholders and seed recipes first, then added recipes.
module {
  /// Recipes whose title or ingredient lines contain `searchText` (trimmed,
  /// case-insensitive), in input order. Empty or over-long queries give [].
  public func search(recipes : [Types.Recipe], searchText : Text) : [Types.Recipe] {
    let q = Search.trim(searchText);
    if (q == "" or q.size() > Search.maxQueryLength) return [];
    Array.filter<Types.Recipe>(recipes, func r = Search.matches(r, q));
  };

  /// Recipes that use at least one of the `have` ingredients, best first: most
  /// matched lines, then fewest missing lines, then input order.
  public func rankMatches(recipes : [Types.Recipe], have : [Text], summary : Types.Recipe -> Types.RecipeSummary) : [Types.IngredientMatch] {
    let entries = Pantry.cleanHave(have);
    if (entries.size() == 0) return [];
    let found = List.empty<(Nat, Types.IngredientMatch)>();
    for (r in recipes.values()) {
      let parts = Pantry.split(r, entries);
      if (parts.matched.size() > 0) {
        List.add(found, (List.size(found), { recipe = summary(r); matched = parts.matched; missing = parts.missing }));
      };
    };
    let sorted = Array.sort<(Nat, Types.IngredientMatch)>(
      List.toArray(found),
      func((i, a), (j, b)) {
        switch (Nat.compare(b.matched.size(), a.matched.size())) {
          case (#equal) switch (Nat.compare(a.missing.size(), b.missing.size())) {
            case (#equal) Nat.compare(i, j);
            case o o;
          };
          case o o;
        };
      },
    );
    Array.map<(Nat, Types.IngredientMatch), Types.IngredientMatch>(sorted, func(_, m) = m);
  };

  /// The caller's favourite recipes in input order. Anonymous callers and
  /// callers without favourites get [].
  public func favourites(recipes : [Types.Recipe], store : Favourites.Store, caller : Principal) : [Types.Recipe] {
    if (Principal.isAnonymous(caller) or not Favourites.hasAny(store, caller)) return [];
    Array.filter<Types.Recipe>(recipes, func r = Favourites.has(store, caller, r.id));
  };

  /// Index in `added` of the recipe with this id if `caller` may edit it,
  /// otherwise the reason. Built-in recipes are never editable.
  public func editableIndex(builtIn : [Types.Recipe], added : [Types.Recipe], id : Text, caller : Principal) : Result.Result<Nat, Text> {
    switch (Array.findIndex<Types.Recipe>(added, func r = r.id == id)) {
      case (?i) switch (Recipes.checkEditor(added[i], caller)) {
        case (#ok) #ok(i);
        case (#err(e)) #err(e);
      };
      case null {
        if (Array.any<Types.Recipe>(builtIn, func r = r.id == id)) #err(Recipes.notAuthorMessage) else #err("Recipe not found");
      };
    };
  };
};
