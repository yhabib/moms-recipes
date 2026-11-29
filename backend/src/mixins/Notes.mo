import Array "mo:core/Array";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Result "mo:core/Result";
import Time "mo:core/Time";
import Notes "../lib/Notes";
import Types "../types";

/// Public notes API. main.mo injects the hard-coded `placeholders`, the
/// persistent `added` recipes (to check that a recipe exists) and the
/// persistent `notes` store.
mixin (
  placeholders : [Types.Recipe],
  added : List.List<Types.Recipe>,
  notes : Notes.Store,
) {
  func noteRecipeExists(id : Text) : Bool {
    Array.any<Types.Recipe>(placeholders, func r = r.id == id) or
    List.any<Types.Recipe>(added, func r = r.id == id);
  };

  /// Adds a note (trimmed, at most 500 characters) to a recipe and returns its id.
  /// The caller must be signed in and may add at most 20 notes per UTC day;
  /// deleting a note does not free a slot.
  public shared ({ caller }) func addNote(recipeId : Text, text : Text) : async Result.Result<Nat, Text> {
    if (Principal.isAnonymous(caller)) return #err("Sign in to add a note.");
    if (not noteRecipeExists(recipeId)) return #err("Recipe not found.");
    Notes.add(notes, caller, recipeId, text, Time.now());
  };

  /// The notes of a recipe, newest first. Unknown recipes and recipes without
  /// notes return an empty list.
  public query func listNotes(recipeId : Text) : async [Types.Note] {
    Notes.list(notes, recipeId);
  };

  /// Deletes a note. Only its author, who must be signed in, may do so.
  public shared ({ caller }) func deleteNote(noteId : Nat) : async Result.Result<(), Text> {
    if (Principal.isAnonymous(caller)) return #err("Sign in to delete a note.");
    Notes.remove(notes, caller, noteId);
  };
};
