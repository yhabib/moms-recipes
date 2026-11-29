import Array "mo:core/Array";
import List "mo:core/List";
import Text "mo:core/Text";
import Search "Search";
import Words "Words";
import Types "../types";

/// Pure helpers for `matchIngredients`: split text into words, ignore simple
/// plurals, and decide which ingredient lines of a recipe the user has.
module {
  let maxEntries = 50;

  /// Re-exports of `Words.words` and `Words.singular`, kept for existing callers.
  public let words = Words.words;
  public let singular = Words.singular;

  /// The usable entries of `have` as lists of singular words: trimmed, blank and
  /// over-long entries dropped, the first 50 kept, entries without words dropped.
  public func cleanHave(have : [Text]) : [[Text]] {
    let result = List.empty<[Text]>();
    var kept = 0;
    label entries for (raw in have.vals()) {
      if (kept >= maxEntries) break entries;
      let entry = Search.trim(raw);
      if (entry == "" or entry.size() > Search.maxQueryLength) continue entries;
      kept += 1;
      let ws = Array.map<Text, Text>(Words.words(entry), Words.singular);
      if (ws.size() > 0) List.add(result, ws);
    };
    List.toArray(result);
  };

  /// True if the entry's words appear as consecutive words of the line, comparing
  /// singular forms.
  public func lineMatches(entry : [Text], line : Text) : Bool {
    let lw = Array.map<Text, Text>(Words.words(line), Words.singular);
    let n = entry.size();
    if (n == 0 or n > lw.size()) return false;
    var start = 0;
    while (start + n <= lw.size()) {
      var j = 0;
      while (j < n and lw[start + j] == entry[j]) j += 1;
      if (j == n) return true;
      start += 1;
    };
    false;
  };

  /// A recipe's ingredient lines split into those matched by some entry and the
  /// rest, both in recipe order.
  public func split(recipe : Types.Recipe, entries : [[Text]]) : { matched : [Text]; missing : [Text] } {
    let lines = Search.ingredients(recipe.markdown);
    let isMatch = func(line : Text) : Bool = Array.any<[Text]>(entries, func e = lineMatches(e, line));
    {
      matched = Array.filter<Text>(lines, isMatch);
      missing = Array.filter<Text>(lines, func l = not isMatch(l));
    };
  };
};
