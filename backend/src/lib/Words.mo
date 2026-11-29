import Array "mo:core/Array";
import Char "mo:core/Char";
import List "mo:core/List";
import Text "mo:core/Text";

/// Pure word helpers shared by `Search` and `Pantry`: split text into words and
/// ignore simple plurals.
module {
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
};
