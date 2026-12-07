```shell
# Each sub-request is a JSON object in the --search array. Save it to a file:
cat > search_requests.json << 'EOF'
[
  {"data": [[0.3580376395471989, -0.6023495712049978, 0.18414012509913835]], "annsField": "text_dense", "params": {"nprobe": 10}, "limit": 2},
  {"data": ["white headphones, quiet and comfortable"], "annsField": "text_sparse", "limit": 2},
  {"data": [[0.015829865178701663, 0.5264158340734488]], "annsField": "image_dense", "params": {"nprobe": 10}, "limit": 2}
]
EOF
```
