```shell
cat > collection.json << 'EOF'
{
  "collectionName": "my_collection",
  "schema": {
    "autoId": false,
    "functions": [
      {"name": "text_bm25_emb", "type": "BM25", "inputFieldNames": ["text"], "outputFieldNames": ["text_sparse"], "params": {}}
    ],
    "fields": [
      {"fieldName": "id", "dataType": "Int64", "isPrimary": true},
      {"fieldName": "text", "dataType": "VarChar", "elementTypeParams": {"max_length": 1000, "enable_analyzer": true}},
      {"fieldName": "text_dense", "dataType": "FloatVector", "elementTypeParams": {"dim": "768"}},
      {"fieldName": "text_sparse", "dataType": "SparseFloatVector"},
      {"fieldName": "image_dense", "dataType": "FloatVector", "elementTypeParams": {"dim": "512"}}
    ]
  },
  "indexParams": [
    {"fieldName": "text_dense", "indexName": "text_dense_index", "indexType": "AUTOINDEX", "metricType": "IP"},
    {"fieldName": "text_sparse", "indexName": "text_sparse_index", "indexType": "SPARSE_INVERTED_INDEX", "metricType": "BM25", "params": {"inverted_index_algo": "DAAT_MAXSCORE"}},
    {"fieldName": "image_dense", "indexName": "image_dense_index", "indexType": "AUTOINDEX", "metricType": "IP"}
  ]
}
EOF

zilliz collection create --body file://collection.json
```
