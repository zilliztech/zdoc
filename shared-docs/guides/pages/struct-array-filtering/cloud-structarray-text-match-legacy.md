- **Same-element conditions**: When an `element_filter` or `MATCH_*` predicate combines several subfield conditions with `&&`, all conditions must be satisfied by the same Struct element. `MATCH_ANY(reviews, $[lang] == "en" && PHRASE_MATCH($[body], "new york"))` selects an entity only when one review element has `lang` set to `"en"` and its `body` contains the exact phrase `"new york"`. An English review with a different body plus a separate review whose body contains the phrase do not match the filter.

- **Per-element indexing and phrase isolation**: Each Struct element is indexed as its own document in element-offset order. Phrase positions are isolated within individual elements, so a phrase cannot match across two separate elements at any slop value. For example, review bodies `"new"` and `"york"` stored in two separate elements never satisfy `PHRASE_MATCH($[body], "new york")`.

- **Null and empty-array semantics**: A null subfield value keeps its element position and validity, and follows the element-level null rules above: the predicate is unknown and the enclosing quantifier counts the element as a miss (see [Null values in element-level predicates](#Null-values-in-element-level-predicates)). An empty StructArray contributes zero elements, and `MATCH_ANY` returns `false` while `MATCH_ALL` returns `true` on it.

- **Added subfields**: Text match also works on a scalar `VARCHAR` subfield added to an existing collection with the analyzer flags set. Struct elements that predate the subfield read as null values and never match a text predicate.

- **Analyzers**: Configure a single analyzer with `analyzer_params`. `multi_analyzer_params` is not supported on StructArray `VARCHAR` subfields, and text highlighting (`LexicalHighlighter`) is not supported on them either.

- **Scope**: Text match functions are supported only on scalar `VARCHAR` subfields of a StructArray inside `element_filter` or `MATCH_*`. They are not supported on top-level `Array<VARCHAR>` fields, nested array subfields, or `$[subfield]` expressions outside `element_filter` / `MATCH_*`.

- **Legacy collections**: `VARCHAR` subfields created before StructArray text-match support that had `enable_analyzer` or `enable_match` stored remain inactive.
