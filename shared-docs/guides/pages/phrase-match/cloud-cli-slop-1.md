```shell
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Search documents containing "learning machine" with slop=1
zilliz collection search --collection-name tech_articles --vector-field embeddings --vectors '[[0.1,0.2,0.3,0.4,0.5]]' --filter "PHRASE_MATCH(text, 'learning machine', 1)" --limit 10 --output-fields "id,text"
```
