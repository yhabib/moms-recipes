import Array "mo:core/Array";
import Char "mo:core/Char";
import List "mo:core/List";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Types "../types";
import Words "Words";

/// Pure search helpers: match and rank a query against a recipe's title and ingredients.
module {
  public let maxQueryLength = 100;

  public func trim(t : Text) : Text = Text.trim(t, #predicate(Char.isWhitespace));

  /// The `- ` bullet lines under `## Ingredients`, up to the next `## ` heading,
  /// without the `- ` prefix and trimmed. `[]` if there is no such section.
  public func ingredients(markdown : Text) : [Text] {
    let result = List.empty<Text>();
    var inSection = false;
    label lines for (raw in Text.split(markdown, #char '\n')) {
      let line = trim(raw);
      if (Text.startsWith(line, #text "## ")) {
        if (inSection) break lines;
        inSection := trim(Text.trimStart(line, #text "## ")) == "Ingredients";
      } else if (inSection) {
        switch (Text.stripStart(line, #text "- ")) {
          case (?item) List.add(result, trim(item));
          case null {};
        };
      };
    };
    List.toArray(result);
  };

  /// True if the trimmed query is a case-insensitive substring of the recipe's
  /// title or of one of its ingredient lines. Steps and description are ignored.
  public func matches(recipe : Types.Recipe, searchText : Text) : Bool {
    let needle = Text.toLower(trim(searchText));
    let hit = func(t : Text) : Bool = Text.contains(Text.toLower(t), #text needle);
    hit(recipe.title) or Array.any<Text>(ingredients(recipe.markdown), hit);
  };

  /// 0 = whole-word match in the title, 1 = part-of-word match in the title,
  /// 2 = whole-word match in an ingredient line, 3 = part-of-word match in one.
  /// A whole-word match means the query's words appear as consecutive words of
  /// the text, comparing singular forms (egg/eggs); a part-of-word match is any
  /// other case-insensitive substring match of the trimmed query.
  /// `null` if the title and the ingredient lines do not match, or the query is
  /// blank or longer than `maxQueryLength`. Steps and description are ignored.
  public func rank(recipe : Types.Recipe, searchText : Text) : ?Nat {
    let q = trim(searchText);
    if (q == "" or q.size() > maxQueryLength) return null;
    let needle = Text.toLower(q);
    let qWords = Array.map<Text, Text>(Words.words(q), Words.singular);
    // 0 = whole-word match, 1 = part-of-word match, null = no match.
    let kind = func(text : Text) : ?Nat {
      if (wholeWords(qWords, text)) ?0
      else if (Text.contains(Text.toLower(text), #text needle)) ?1
      else null;
    };
    switch (kind(recipe.title)) {
      case (?k) return ?k;
      case null {};
    };
    var best : ?Nat = null;
    for (line in ingredients(recipe.markdown).vals()) {
      switch (kind(line)) {
        case (?0) return ?2;
        case (?_) best := ?3;
        case null {};
      };
    };
    best;
  };

  /// The recipes that match `searchText` (see `rank`), best rank first; recipes
  /// with the same rank keep their input order. Empty or over-long queries give [].
  public func search(recipes : [Types.Recipe], searchText : Text) : [Types.Recipe] {
    let found = List.empty<(Nat, Nat, Types.Recipe)>();
    var i = 0;
    for (r in recipes.vals()) {
      switch (rank(r, searchText)) {
        case (?k) List.add(found, (k, i, r));
        case null {};
      };
      i += 1;
    };
    let sorted = Array.sort<(Nat, Nat, Types.Recipe)>(
      List.toArray(found),
      func((k1, i1, _), (k2, i2, _)) = switch (Nat.compare(k1, k2)) {
        case (#equal) Nat.compare(i1, i2);
        case o o;
      },
    );
    Array.map<(Nat, Nat, Types.Recipe), Types.Recipe>(sorted, func(_, _, r) = r);
  };

  /// True if `qWords` (singular forms, non-empty) appear as consecutive words of `text`.
  func wholeWords(qWords : [Text], text : Text) : Bool {
    let tw = Array.map<Text, Text>(Words.words(text), Words.singular);
    let n = qWords.size();
    if (n == 0 or n > tw.size()) return false;
    var start = 0;
    while (start + n <= tw.size()) {
      var j = 0;
      while (j < n and tw[start + j] == qWords[j]) j += 1;
      if (j == n) return true;
      start += 1;
    };
    false;
  };
};
