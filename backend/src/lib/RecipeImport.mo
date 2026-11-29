import Array "mo:core/Array";
import Char "mo:core/Char";
import Iter "mo:core/Iter";
import List "mo:core/List";
import Nat32 "mo:core/Nat32";
import Result "mo:core/Result";
import Text "mo:core/Text";
import Types "../types";
import RecipesLib "Recipes";

/// Pure logic for importing a recipe from a web page: checks the page URL and
/// reads the schema.org `Recipe` JSON-LD of an HTML page into a draft
/// `Types.NewRecipe`. Nothing here saves anything or talks to the network.
module {
  /// The error `parsePage` returns when the page has no schema.org Recipe data.
  public let noRecipeMessage = "No recipe data found on this page";

  /// The longest URL the IC accepts for an HTTPS outcall, in UTF-8 bytes.
  let maxUrlBytes = 8192;
  /// Nesting limit of the JSON reader, so hostile input cannot exhaust the stack.
  let maxJsonDepth = 64;

  // ---------------------------------------------------------------- URL

  /// Checks that `url` is an acceptable `https://` URL and returns it trimmed.
  public func checkUrl(url : Text) : Result.Result<Text, Text> {
    let trimmed = trim(url);
    if (trimmed == "") return #err("Enter a URL");
    let cs = trimmed.toArray();
    if (not startsWithLower(cs, 0, cs.size(), "https://".toArray())) {
      return #err("Only https:// URLs are supported");
    };
    let invalid = "Enter a valid https:// URL";
    var hostLength = 0;
    var inHost = true;
    var i = 8;
    while (i < cs.size()) {
      let c = cs[i];
      let code = c.toNat32();
      if (Char.isWhitespace(c) or code < 0x20 or (code >= 0x7f and code <= 0x9f)) {
        return #err(invalid);
      };
      if (inHost) {
        if (c == '/' or c == '?' or c == '#') { inHost := false } else {
          hostLength += 1;
        };
      };
      i += 1;
    };
    if (hostLength == 0) return #err(invalid);
    if (trimmed.encodeUtf8().size() > maxUrlBytes) return #err("URL is too long");
    #ok(trimmed)
  };

  // ------------------------------------------------------------ the page

  /// Reads the first schema.org `Recipe` found in the JSON-LD blocks of the
  /// HTML page `body` and returns it as a draft recipe.
  public func parsePage(body : Blob) : Result.Result<Types.NewRecipe, Text> {
    let page = switch (Text.decodeUtf8(body)) {
      case (null) { return #err("The page is not valid UTF-8 text") };
      case (?t) { t };
    };
    let cs = page.toArray();
    let n = cs.size();
    let scriptWord = "script".toArray();
    let closeWord = "</script".toArray();
    var found : ?[(Text, Json)] = null;
    var i = 0;
    while (i < n and found == null) {
      if (cs[i] != '<' or not startsWithLower(cs, i + 1, n, scriptWord)) {
        i += 1;
      } else {
        let afterName = i + 1 + scriptWord.size();
        if (afterName < n and not (Char.isWhitespace(cs[afterName]) or cs[afterName] == '>' or cs[afterName] == '/')) {
          i += 1;
        } else {
          switch (readOpeningTag(cs, afterName, n)) {
            case (null) { i := n };
            case (?(isLd, contentStart)) {
              var end = contentStart;
              while (end < n and not (cs[end] == '<' and startsWithLower(cs, end, n, closeWord))) {
                end += 1;
              };
              if (isLd) {
                switch (parseJson(cs, contentStart, end)) {
                  case (null) {};
                  case (?json) { found := findRecipe(json) };
                };
              };
              i := end + 1;
            };
          };
        };
      };
    };
    switch (found) {
      case (null) #err(noRecipeMessage);
      case (?fields) buildDraft(fields);
    }
  };

  /// Reads the attributes of a `<script` tag starting at `from` (just after the
  /// tag name). Returns whether its `type` is `application/ld+json` and the
  /// index after the closing `>`; `null` when the tag never ends.
  func readOpeningTag(cs : [Char], from : Nat, n : Nat) : ?(Bool, Nat) {
    let ldType = "application/ld+json".toArray();
    var isLd = false;
    var i = from;
    while (i < n) {
      let c = cs[i];
      if (c == '>') return ?(isLd, i + 1);
      if (Char.isWhitespace(c) or c == '/') { i += 1 } else {
        let nameStart = i;
        while (i < n and not (Char.isWhitespace(cs[i]) or cs[i] == '=' or cs[i] == '>' or cs[i] == '/')) {
          i += 1;
        };
        let isType = i == nameStart + 4 and startsWithLower(cs, nameStart, n, "type".toArray());
        while (i < n and Char.isWhitespace(cs[i])) { i += 1 };
        if (i < n and cs[i] == '=') {
          i += 1;
          while (i < n and Char.isWhitespace(cs[i])) { i += 1 };
          if (i >= n) return null;
          var valueStart = i;
          var valueEnd = i;
          if (cs[i] == '\u{22}' or cs[i] == '\u{27}') {
            let quote = cs[i];
            i += 1;
            valueStart := i;
            while (i < n and cs[i] != quote) { i += 1 };
            if (i >= n) return null;
            valueEnd := i;
            i += 1;
          } else {
            while (i < n and not (Char.isWhitespace(cs[i]) or cs[i] == '>')) { i += 1 };
            valueEnd := i;
          };
          if (isType) {
            // Trim whitespace around the value, then compare ignoring case.
            while (valueStart < valueEnd and Char.isWhitespace(cs[valueStart])) { valueStart += 1 };
            while (valueEnd > valueStart and Char.isWhitespace(cs[valueEnd - 1])) { valueEnd -= 1 };
            if (valueEnd == valueStart + ldType.size() and startsWithLower(cs, valueStart, valueEnd, ldType)) {
              isLd := true;
            };
          };
        };
      };
    };
    null
  };

  // ---------------------------------------------------------------- JSON

  type Json = {
    #obj : [(Text, Json)];
    #arr : [Json];
    #str : Text;
    #num : Text;
    #bool : Bool;
    #nul;
  };

  /// Parses `cs[from:to]` as one JSON value; `null` on any syntax error.
  func parseJson(cs : [Char], from : Nat, to : Nat) : ?Json {
    var pos = from;

    func skipWs() {
      while (pos < to and (cs[pos] == ' ' or cs[pos] == '\n' or cs[pos] == '\r' or cs[pos] == '\t')) {
        pos += 1;
      };
    };

    func hex4() : ?Nat32 {
      if (pos + 4 > to) return null;
      var v : Nat32 = 0;
      var k = 0;
      while (k < 4) {
        switch (hexValue(cs[pos + k])) {
          case (null) { return null };
          case (?d) { v := v * 16 + d };
        };
        k += 1;
      };
      pos += 4;
      ?v
    };

    // `pos` is at the opening quote.
    func readString() : ?Text {
      pos += 1;
      let buf = List.empty<Char>();
      while (pos < to) {
        let c = cs[pos];
        pos += 1;
        if (c == '\u{22}') return ?Text.fromIter(buf.values());
        if (c != '\\') { buf.add(c) } else {
          if (pos >= to) return null;
          let e = cs[pos];
          pos += 1;
          if (e == '\u{22}') { buf.add('\u{22}') } else if (e == '\\') { buf.add('\\') } else if (e == '/') {
            buf.add('/');
          } else if (e == 'b') { buf.add(Nat32.toChar(8)) } else if (e == 'f') {
            buf.add(Nat32.toChar(12));
          } else if (e == 'n') { buf.add('\n') } else if (e == 'r') { buf.add('\r') } else if (e == 't') {
            buf.add('\t');
          } else if (e == 'u') {
            let hi = switch (hex4()) { case (null) { return null }; case (?v) { v } };
            if (hi >= 0xD800 and hi <= 0xDBFF) {
              // A high surrogate needs a following \uDC00-\uDFFF.
              var combined : ?Nat32 = null;
              if (pos + 1 < to and cs[pos] == '\\' and cs[pos + 1] == 'u') {
                let save = pos;
                pos += 2;
                switch (hex4()) {
                  case (?lo) {
                    if (lo >= 0xDC00 and lo <= 0xDFFF) {
                      combined := ?(0x10000 + (hi - 0xD800) * 0x400 + (lo - 0xDC00));
                    } else { pos := save };
                  };
                  case (null) { pos := save };
                };
              };
              switch (combined) {
                case (?cp) { buf.add(Nat32.toChar(cp)) };
                case (null) { buf.add(Nat32.toChar(0xFFFD)) };
              };
            } else if (hi >= 0xDC00 and hi <= 0xDFFF) {
              buf.add(Nat32.toChar(0xFFFD));
            } else {
              buf.add(Nat32.toChar(hi));
            };
          } else { return null };
        };
      };
      null
    };

    func readWord(word : Text) : Bool {
      let w = word.toArray();
      if (pos + w.size() > to) return false;
      var k = 0;
      while (k < w.size()) {
        if (cs[pos + k] != w[k]) return false;
        k += 1;
      };
      pos += w.size();
      true
    };

    func readValue(depth : Nat) : ?Json {
      if (depth > maxJsonDepth) return null;
      skipWs();
      if (pos >= to) return null;
      let c = cs[pos];
      if (c == '{') {
        pos += 1;
        let fields = List.empty<(Text, Json)>();
        skipWs();
        if (pos < to and cs[pos] == '}') {
          pos += 1;
          return ?#obj([]);
        };
        loop {
          skipWs();
          if (pos >= to or cs[pos] != '\u{22}') return null;
          let key = switch (readString()) { case (null) { return null }; case (?k) { k } };
          skipWs();
          if (pos >= to or cs[pos] != ':') return null;
          pos += 1;
          let v = switch (readValue(depth + 1)) { case (null) { return null }; case (?v) { v } };
          fields.add((key, v));
          skipWs();
          if (pos >= to) return null;
          if (cs[pos] == ',') { pos += 1 } else if (cs[pos] == '}') {
            pos += 1;
            return ?#obj(fields.toArray());
          } else { return null };
        };
      } else if (c == '[') {
        pos += 1;
        let items = List.empty<Json>();
        skipWs();
        if (pos < to and cs[pos] == ']') {
          pos += 1;
          return ?#arr([]);
        };
        loop {
          let v = switch (readValue(depth + 1)) { case (null) { return null }; case (?v) { v } };
          items.add(v);
          skipWs();
          if (pos >= to) return null;
          if (cs[pos] == ',') { pos += 1 } else if (cs[pos] == ']') {
            pos += 1;
            return ?#arr(items.toArray());
          } else { return null };
        };
      } else if (c == '\u{22}') {
        switch (readString()) {
          case (null) { null };
          case (?s) { ?#str(s) };
        }
      } else if (c == 't') {
        if (readWord("true")) ?#bool(true) else null
      } else if (c == 'f') {
        if (readWord("false")) ?#bool(false) else null
      } else if (c == 'n') {
        if (readWord("null")) ?#nul else null
      } else if (c == '-' or Char.isDigit(c)) {
        let start = pos;
        while (pos < to and (Char.isDigit(cs[pos]) or cs[pos] == '-' or cs[pos] == '+' or cs[pos] == '.' or cs[pos] == 'e' or cs[pos] == 'E')) {
          pos += 1;
        };
        ?#num(Text.fromIter(cs.sliceToArray(start, pos).values()))
      } else { null }
    };

    switch (readValue(0)) {
      case (null) { null };
      case (?v) {
        skipWs();
        if (pos == to) ?v else null
      };
    }
  };

  func hexValue(c : Char) : ?Nat32 {
    let code = c.toNat32();
    if (code >= 0x30 and code <= 0x39) ?(code - 0x30) else if (code >= 0x61 and code <= 0x66) {
      ?(code - 0x61 + 10)
    } else if (code >= 0x41 and code <= 0x46) { ?(code - 0x41 + 10) } else null
  };

  // --------------------------------------------------- finding the recipe

  /// Depth-first, in document order: the fields of the first object whose
  /// `@type` names Recipe.
  func findRecipe(json : Json) : ?[(Text, Json)] {
    switch (json) {
      case (#obj(fields)) {
        if (isRecipe(fields)) return ?fields;
        for ((_, v) in fields.values()) {
          switch (findRecipe(v)) {
            case (null) {};
            case (found) { return found };
          };
        };
        null
      };
      case (#arr(items)) {
        for (v in items.values()) {
          switch (findRecipe(v)) {
            case (null) {};
            case (found) { return found };
          };
        };
        null
      };
      case (_) { null };
    }
  };

  func isRecipe(fields : [(Text, Json)]) : Bool {
    func names(t : Text) : Bool = t == "Recipe" or t.endsWith(#text "/Recipe") or t.endsWith(#text ":Recipe");
    switch (field(fields, "@type")) {
      case (? #str(t)) { names(t) };
      case (? #arr(items)) {
        for (item in items.values()) {
          switch (item) {
            case (#str(t)) { if (names(t)) return true };
            case (_) {};
          };
        };
        false
      };
      case (_) { false };
    }
  };

  /// The value of the first field called `key`.
  func field(fields : [(Text, Json)], key : Text) : ?Json {
    for ((k, v) in fields.values()) {
      if (k == key) return ?v;
    };
    null
  };

  // ------------------------------------------------------ the draft recipe

  func buildDraft(r : [(Text, Json)]) : Result.Result<Types.NewRecipe, Text> {
    let name = switch (field(r, "name")) {
      case (? #str(t)) { cut(clean(t), RecipesLib.maxNameLength) };
      case (_) { "" };
    };
    if (name == "") return #err("The recipe data on this page has no name");
    let description = switch (field(r, "description")) {
      case (? #str(t)) { cut(clean(t), RecipesLib.maxDescriptionLength) };
      case (_) { "" };
    };
    let servings = switch (field(r, "recipeYield")) {
      case (null) { 1 };
      case (?y) { firstWholeNumber(y, 0) ?? 1 };
    };
    let ingredientField = switch (field(r, "recipeIngredient")) {
      case (null) { field(r, "ingredients") };
      case (found) { found };
    };
    let ingredients = switch (ingredientField) {
      case (null) { [] };
      case (?v) { cleanLines(strings(v), RecipesLib.maxLines) };
    };
    let steps = List.empty<Text>();
    switch (field(r, "recipeInstructions")) {
      case (null) {};
      case (?v) { collectSteps(v, steps, 0) };
    };
    let stepLines = cleanLines(steps.toArray(), RecipesLib.maxLines);
    let tags = collectTags(r);
    #ok({
      name;
      description;
      servings;
      ingredients;
      steps = stepLines;
      tags = if (tags.size() == 0) null else ?tags;
      prepMinutes = null;
      cookMinutes = null;
      difficulty = null;
      photo = null;
    })
  };

  /// The strings of a JSON string or array of strings.
  func strings(json : Json) : [Text] {
    switch (json) {
      case (#str(t)) { [t] };
      case (#arr(items)) {
        let out = List.empty<Text>();
        for (item in items.values()) {
          switch (item) {
            case (#str(t)) { out.add(t) };
            case (_) {};
          };
        };
        out.toArray()
      };
      case (_) { [] };
    }
  };

  /// Cleans each line, drops blank ones and keeps at most `limit` of them.
  func cleanLines(lines : [Text], limit : Nat) : [Text] {
    let out = List.empty<Text>();
    for (line in lines.values()) {
      if (out.size() < limit) {
        let t = cut(clean(line), RecipesLib.maxLineLength);
        if (t != "") out.add(t);
      };
    };
    out.toArray()
  };

  /// The first whole number >= 1 in a number, a string or an array of these.
  func firstWholeNumber(json : Json, depth : Nat) : ?Nat {
    switch (json) {
      case (#num(t)) { firstNumberIn(t) };
      case (#str(t)) { firstNumberIn(t) };
      case (#arr(items)) {
        if (depth > 0) return null;
        for (item in items.values()) {
          switch (firstWholeNumber(item, depth + 1)) {
            case (null) {};
            case (found) { return found };
          };
        };
        null
      };
      case (_) { null };
    }
  };

  func firstNumberIn(t : Text) : ?Nat {
    var value = 0;
    var digits = 0;
    for (c in t.chars()) {
      if (Char.isDigit(c)) {
        digits += 1;
        if (digits <= 9) value := value * 10 + Nat32.toNat(c.toNat32() - 0x30);
      } else {
        if (digits > 0 and digits <= 9 and value >= 1) return ?value;
        value := 0;
        digits := 0;
      };
    };
    if (digits > 0 and digits <= 9 and value >= 1) ?value else null
  };

  /// Flattens `recipeInstructions` into raw step texts, in order.
  func collectSteps(json : Json, out : List.List<Text>, depth : Nat) {
    if (depth > maxJsonDepth) return;
    switch (json) {
      case (#str(t)) { for (line in splitInstructions(t).values()) out.add(line) };
      case (#arr(items)) { for (item in items.values()) collectSteps(item, out, depth + 1) };
      case (#obj(fields)) {
        switch (field(fields, "itemListElement")) {
          case (?list) { collectSteps(list, out, depth + 1) };
          case (null) {
            switch (field(fields, "text")) {
              case (? #str(t)) { out.add(t) };
              case (_) {
                switch (field(fields, "name")) {
                  case (? #str(t)) { out.add(t) };
                  case (_) {};
                };
              };
            };
          };
        };
      };
      case (_) {};
    };
  };

  /// Splits an instruction text into lines at newlines and at HTML
  /// `<br>`, `</p>` and `</li>` tags.
  func splitInstructions(t : Text) : [Text] {
    let cs = t.toArray();
    let n = cs.size();
    let lines = List.empty<Text>();
    var cur = List.empty<Char>();
    func flush() {
      lines.add(Text.fromIter(cur.values()));
      cur := List.empty<Char>();
    };
    var i = 0;
    while (i < n) {
      let c = cs[i];
      if (c == '\n' or c == '\r') {
        flush();
        i += 1;
      } else if (c == '<') {
        let end = boundaryTagEnd(cs, i, n);
        if (end == 0) {
          cur.add(c);
          i += 1;
        } else {
          flush();
          i := end;
        };
      } else {
        cur.add(c);
        i += 1;
      };
    };
    flush();
    lines.toArray()
  };

  /// When a `<br>`, `</p>` or `</li>` tag starts at `i`, the index after its
  /// `>`; otherwise 0.
  func boundaryTagEnd(cs : [Char], i : Nat, n : Nat) : Nat {
    var k = i + 1;
    let closing = k < n and cs[k] == '/';
    if (closing) k += 1;
    let words : [Text] = if (closing) ["p", "li"] else ["br"];
    for (w in words.values()) {
      let word = w.toArray();
      if (startsWithLower(cs, k, n, word)) {
        let after = k + word.size();
        if (after < n and (cs[after] == '>' or cs[after] == '/' or Char.isWhitespace(cs[after]))) {
          var j = after;
          while (j < n and j < after + 200) {
            if (cs[j] == '>') return j + 1;
            j += 1;
          };
        };
      };
    };
    0
  };

  func collectTags(r : [(Text, Json)]) : [Text] {
    let tags = List.empty<Text>();
    func add(raw : Text) {
      if (tags.size() < RecipesLib.maxTags) {
        let t = trim(clean(raw)).toLower();
        if (t != "" and t.size() <= RecipesLib.maxTagLength and not tags.contains(t)) tags.add(t);
      };
    };
    for (key in ["recipeCategory", "recipeCuisine"].values()) {
      switch (field(r, key)) {
        case (?v) { for (t in strings(v).values()) add(t) };
        case (null) {};
      };
    };
    switch (field(r, "keywords")) {
      case (?v) {
        for (t in strings(v).values()) {
          for (part in t.split(#char ',')) add(part);
        };
      };
      case (null) {};
    };
    tags.toArray()
  };

  // ------------------------------------------------------- text cleaning

  func trim(t : Text) : Text = Text.trim(t, #predicate(Char.isWhitespace));

  /// Keeps the first `limit` characters (never splitting one) and re-trims.
  func cut(t : Text, limit : Nat) : Text {
    if (t.size() <= limit) return t;
    trim(Text.fromIter(t.chars().take(limit)))
  };

  /// Decodes HTML entities, removes HTML tags, collapses whitespace runs to a
  /// single space and trims.
  func clean(t : Text) : Text {
    let decoded = decodeEntities(t.toArray());
    let n = decoded.size();
    let out = List.empty<Char>();
    var pendingSpace = false;
    // Once a search for `>` fails there is none further on: stop searching.
    var noMoreGt = false;
    var i = 0;
    while (i < n) {
      let c = decoded[i];
      let startsTag = c == '<' and i + 1 < n and (Char.isAlphabetic(decoded[i + 1]) or decoded[i + 1] == '/' or decoded[i + 1] == '!');
      var tagEnd = 0;
      if (startsTag and not noMoreGt) {
        var j = i + 1;
        while (j < n and decoded[j] != '>') { j += 1 };
        if (j < n) { tagEnd := j + 1 } else { noMoreGt := true };
      };
      if (tagEnd > 0) {
        // A tag separates words, e.g. `a<br>b`.
        pendingSpace := true;
        i := tagEnd;
      } else {
        if (Char.isWhitespace(c)) { pendingSpace := true } else {
          if (pendingSpace and out.size() > 0) out.add(' ');
          pendingSpace := false;
          out.add(c);
        };
        i += 1;
      };
    };
    Text.fromIter(out.values())
  };

  func decodeEntities(cs : [Char]) : [Char] {
    let n = cs.size();
    let out = List.empty<Char>();
    var i = 0;
    while (i < n) {
      let c = cs[i];
      if (c != '&') {
        out.add(c);
        i += 1;
      } else {
        var semi = 0;
        var j = i + 1;
        while (semi == 0 and j < n and j <= i + 12) {
          if (cs[j] == ';') semi := j;
          j += 1;
        };
        switch (if (semi == 0) null else entityChar(cs, i + 1, semi)) {
          case (?decoded) {
            out.add(decoded);
            i := semi + 1;
          };
          case (null) {
            out.add(c);
            i += 1;
          };
        };
      };
    };
    out.toArray()
  };

  /// The character for the entity name `cs[from:to]` (between `&` and `;`).
  func entityChar(cs : [Char], from : Nat, to : Nat) : ?Char {
    if (to <= from) return null;
    if (cs[from] == '#') {
      var hex = false;
      var k = from + 1;
      if (k < to and (cs[k] == 'x' or cs[k] == 'X')) {
        hex := true;
        k += 1;
      };
      if (k >= to or to > k + 7) return null;
      var v : Nat32 = 0;
      while (k < to) {
        let d = if (hex) hexValue(cs[k]) else if (Char.isDigit(cs[k])) ?(cs[k].toNat32() - 0x30) else null;
        switch (d) {
          case (null) { return null };
          case (?digit) { v := v * (if (hex) 16 else 10) + digit };
        };
        k += 1;
      };
      if (v == 0 or v > 0x10FFFF or (v >= 0xD800 and v <= 0xDFFF)) return null;
      return ?Nat32.toChar(v);
    };
    switch (Text.fromIter(cs.sliceToArray(from, to).values())) {
      case ("amp") { ?'&' };
      case ("lt") { ?'<' };
      case ("gt") { ?'>' };
      case ("quot") { ?'\u{22}' };
      case ("apos") { ?'\u{27}' };
      case ("nbsp") { ?' ' };
      case ("ndash") { ?Nat32.toChar(0x2013) };
      case ("mdash") { ?Nat32.toChar(0x2014) };
      case ("hellip") { ?Nat32.toChar(0x2026) };
      case ("lsquo") { ?Nat32.toChar(0x2018) };
      case ("rsquo") { ?Nat32.toChar(0x2019) };
      case ("ldquo") { ?Nat32.toChar(0x201C) };
      case ("rdquo") { ?Nat32.toChar(0x201D) };
      case ("deg") { ?Nat32.toChar(0xB0) };
      case (_) { null };
    }
  };

  /// Whether `cs[at:limit]` starts with `word` (given in lowercase ASCII),
  /// ignoring the case of ASCII letters in `cs`.
  func startsWithLower(cs : [Char], at : Nat, limit : Nat, word : [Char]) : Bool {
    if (at + word.size() > limit) return false;
    var k = 0;
    while (k < word.size()) {
      if (lowerAscii(cs[at + k]) != word[k]) return false;
      k += 1;
    };
    true
  };

  func lowerAscii(c : Char) : Char {
    let code = c.toNat32();
    if (code >= 0x41 and code <= 0x5A) Nat32.toChar(code + 32) else c
  };
};
