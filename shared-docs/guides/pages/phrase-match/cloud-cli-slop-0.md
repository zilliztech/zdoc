```shell
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Query documents containing exactly "machine learning"
zilliz collection query --collection-name tech_articles --filter "PHRASE_MATCH(text, 'machine learning')" --output-fields "id,text"
```
