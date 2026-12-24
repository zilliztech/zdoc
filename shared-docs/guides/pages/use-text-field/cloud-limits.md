- A `TEXT` field cannot be a primary field, partition key, or clustering key.
- `TEXT` cannot be used as the element type of an `ARRAY` field, including a scalar subfield in a `StructArray`.
- `TEXT` fields do not support default values.
- `TEXT` fields are not supported in external collections.
- Users cannot create a scalar index on a `TEXT` field. When `enable_match=True`, {{var.product_name}} builds a system-managed text index for text matching. This internal index is not a user-created scalar index.
- General scalar filter operators cannot be applied directly to a `TEXT` field. These include comparison operators such as `==` and `!=`, range operators such as `>`, `>=`, `<`, and `<=`, as well as `IN`, `LIKE`, regex operators (`=~` and `!~`), and `IS NULL` or `IS NOT NULL`. To filter by analyzed terms, define the field with `enable_analyzer=True` and `enable_match=True`, and use [`TEXT_MATCH` or `TEXT_MATCH_FUZZY`](keyword-match.md). For relevance-ranked full-text retrieval, use BM25.
- A BM25 or MinHash Function that uses a `TEXT` field as input must be defined when the collection is created. It cannot be added later through `add_function_field` or `AlterCollectionSchema`, even if the existing collection is empty, because {{var.product_name}} cannot backfill the Function output from stored `TEXT` values. To add such a Function to an existing collection, use a `VARCHAR` input field, or recreate the collection with the Function included in its schema. For details about adding a Function and its generated vector field, refer to [Alter Collection Schema](add-fields-to-an-existing-collection.md#Add-a-Function-and-its-generated-vector-field--Milvus-30x).
- Text Embedding Functions also must be defined when the collection is created. Adding them at runtime is not supported.

<Admonition type="info" title="Note">

On clusters compatible with Milvus v3.0.x, `TEXT` fields support `TEXT_MATCH` and `PHRASE_MATCH` when both `enable_analyzer` and `enable_match` are set to `True`. For details, refer to [Phrase Match](phrase-match.md).

</Admonition>
