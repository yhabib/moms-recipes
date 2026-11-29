import Array "mo:core/Array";
import Char "mo:core/Char";
import List "mo:core/List";
import Text "mo:core/Text";
import Search "Search";
import Types "../types";

/// Pure helpers for `matchIngredients`: split text into words, ignore simple
/// plurals, and decide which ingredient lines of a recipe the user has.
module {
  let maxEntries = 50;

  /// Runs of letters and digits in `t`, lowercased.
  public func words(t : Text) : [Text] {
    let result = List.empty<Text>();
    let current = List.empty<Char>();
    let flush = func() {
      if (not List.isEmpty(current)) {
        List.add(result, Text.fromArray(List.toArray(current)));
        List.clear(current);
      };
    };
    for (c in Text.toLower(t).chars()) {
      if (Char.isAlphabetic(c) or Char.isDigit(c)) List.add(current, c) else flush();
    };
    flush();
    List.toArray(result);
  };

  func dropEnd(word : Text, n : Nat) : Text =
    Text.fromArray(Array.sliceToArray(Text.toArray(word), 0, word.size() - n));

  /// `word` without a plural ending: "ies" becomes "y" for words longer than 4
  /// characters (berries -> berry); "es" is dropped after "o", "ch", "sh", "x" or
  /// "ss" (tomatoes -> tomato); otherwise a final "s" is dropped from words longer
  /// than 3 characters that do not end in "ss" (eggs -> egg). Others are unchanged.
  public func singular(word : Text) : Text {
    let ends = func(s : Text) : Bool = Text.endsWith(word, #text s);
    if (word.size() > 4 and ends("ies")) return dropEnd(word, 3) # "y";
    if (ends("oes") or ends("ches") or ends("shes") or ends("xes") or ends("sses")) return dropEnd(word, 2);
    if (word.size() > 3 and ends("s") and not ends("ss")) return dropEnd(word, 1);
    word;
  };

  /// The usable entries of `have` as lists of singular words: trimmed, blank and
  /// over-long entries dropped, the first 50 kept, entries without words dropped.
  public func cleanHave(have : [Text]) : [[Text]] {
    let result = List.empty<[Text]>();
    var kept = 0;
    label entries for (raw in have.vals()) {
      if (kept >= maxEntries) break entries;
      let entry = Search.trim(raw);
      if (entry == "" or entry.size() > Search.maxQueryLength) continue entries;
      let ws = Array.map<Text, Text>(words(entry), singular);
      if (ws.size() > 0) {
        List.add(result, ws);
        kept += 1;
      };
    };
    List.toArray(result);
  };

  /// True if the entry's words appear as consecutive words of the line, comparing
  /// singular forms.
  public func lineMatches(entry : [Text], line : Text) : Bool {
    let lw = Array.map<Text, Text>(words(line), singular);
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
