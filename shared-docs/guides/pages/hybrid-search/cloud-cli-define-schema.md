```shell
# Prerequisite: run `zilliz login` and select your cluster with `zilliz context set`.
# Save the schema to a file and use it in the next step:
cat > schema.json << 'EOF'
{
  "autoId": false,
  "functions": [
    {
      "name": "text_bm25_emb",
      "type": "BM25",
      "inputFieldNames": ["text"],
      "outputFieldNames": ["text_sparse"],
      "params": {}
    }
  ],
  "fields": [
    {"fieldName": "id", "dataType": "Int64", "isPrimary": true},
    {"fieldName": "text", "dataType": "VarChar", "elementTypeParams": {"max_length": 1000, "enable_analyzer": true}},
    {"fieldName": "text_dense", "dataType": "FloatVector", "elementTypeParams": {"dim": "768"}},
    {"fieldName": "text_sparse", "dataType": "SparseFloatVector"},
    {"fieldName": "image_dense", "dataType": "FloatVector", "elementTypeParams": {"dim": "512"}}
  ]
}
EOF
```
