import Iter "mo:core/Iter";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Result "mo:core/Result";
import Text "mo:core/Text";
import Char "mo:core/Char";
import Array "mo:core/Array";
import Types "../types";

/// Helpers on the recipe notes store. Time is passed in (`now`, nanoseconds
/// since 1970) so the logic is deterministic.
module {
  /// `nextId` is the id of the next note; `byRecipe` holds each recipe's notes
  /// keyed by id (recipes without notes have no entry); `recipeOfNote` maps a
  /// note id to its recipe; `daily` holds, per author, the UTC day of their
  /// latest note and how many notes they added that day.
  public type Store = {
    var nextId : Nat;
    byRecipe : Map.Map<Text, Map.Map<Nat, Types.Note>>;
    recipeOfNote : Map.Map<Nat, Text>;
    daily : Map.Map<Principal, { day : Nat; count : Nat }>;
  };

  public let maxLength = 500;
  public let maxPerDay = 20;
  let nanosPerDay = 86_400_000_000_000;

  public func empty() : Store = {
    var nextId = 0;
    byRecipe = Map.empty<Text, Map.Map<Nat, Types.Note>>();
    recipeOfNote = Map.empty<Nat, Text>();
    daily = Map.empty<Principal, { day : Nat; count : Nat }>();
  };

  /// Adds a note by `author` to `recipeId` at time `now` and returns its id.
  /// The text is trimmed; it must not be empty or longer than `maxLength`
  /// characters, and the author may add at most `maxPerDay` notes per UTC day.
  /// Stores nothing on error. Does not check that the recipe exists.
  public func add(store : Store, author : Principal, recipeId : Text, text : Text, now : Int) : Result.Result<Nat, Text> {
    let trimmed = Text.trim(text, #predicate(Char.isWhitespace));
    if (trimmed == "") return #err("Note is empty.");
    if (Text.size(trimmed) > maxLength) return #err("Note is longer than " # Nat.toText(maxLength) # " characters.");
    let day = Int.abs(now) / nanosPerDay;
    let used = switch (Map.get(store.daily, Principal.compare, author)) {
      case (?d) if (d.day == day) d.count else 0;
      case null 0;
    };
    if (used >= maxPerDay) return #err("You can add at most " # Nat.toText(maxPerDay) # " notes a day.");
    let id = store.nextId;
    store.nextId := id + 1;
    let note : Types.Note = { id; recipeId; author; text = trimmed; createdAt = now };
    switch (Map.get(store.byRecipe, Text.compare, recipeId)) {
      case (?notes) Map.add(notes, Nat.compare, id, note);
      case null {
        let notes = Map.empty<Nat, Types.Note>();
        Map.add(notes, Nat.compare, id, note);
        Map.add(store.byRecipe, Text.compare, recipeId, notes);
      };
    };
    Map.add(store.recipeOfNote, Nat.compare, id, recipeId);
    Map.add(store.daily, Principal.compare, author, { day; count = used + 1 });
    #ok(id);
  };

  /// The notes of `recipeId`, newest first (highest id first).
  public func list(store : Store, recipeId : Text) : [Types.Note] {
    switch (Map.get(store.byRecipe, Text.compare, recipeId)) {
      case (?notes) Array.map<(Nat, Types.Note), Types.Note>(Iter.toArray(Map.reverseEntries(notes)), func (_, n) = n);
      case null [];
    };
  };

  /// Removes note `noteId` if `caller` is its author. The daily limit is not
  /// given back. A recipe's last note being removed drops its inner map.
  public func remove(store : Store, caller : Principal, noteId : Nat) : Result.Result<(), Text> {
    let recipeId = switch (Map.get(store.recipeOfNote, Nat.compare, noteId)) {
      case (?r) r;
      case null return #err("Note not found.");
    };
    let notes = switch (Map.get(store.byRecipe, Text.compare, recipeId)) {
      case (?n) n;
      case null return #err("Note not found.");
    };
    switch (Map.get(notes, Nat.compare, noteId)) {
      case (?note) {
        if (note.author != caller) return #err("Only the author can delete this note.");
        Map.remove(notes, Nat.compare, noteId);
        if (Map.isEmpty(notes)) Map.remove(store.byRecipe, Text.compare, recipeId);
        Map.remove(store.recipeOfNote, Nat.compare, noteId);
        #ok;
      };
      case null #err("Note not found.");
    };
  };
};
