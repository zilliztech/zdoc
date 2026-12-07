## Troubleshooting

The following table lists the errors you may encounter when you create or refresh an external collection whose source is a collection on another dedicated cluster (`milvus://`), and how to resolve them.

| Scenario | Error message | Resolution |
| --- | --- | --- |
| Malformed URI or missing segment | `invalid external_source: external_source must be milvus://<instance_id>/<db_name>/<collection_name>` | Correct the URI so that it includes all three segments. |
| Source instance does not exist, or you lack read permission on it | `Source cluster <id> does not exist or you do not have permission to read it.` | Check the instance ID and the permissions of your API key. |
| Source collection does not exist | `Source collection <name> on cluster <id> is unavailable: ... collection not found ...` | Check the database name and the collection name. |
| Format conflict | `external_spec.format must be "milvus-table" (or omitted) for a milvus:// source, got "parquet"` | Omit `external_spec`, or set its `format` to `milvus-table`. |
| Concurrent refresh | `Refresh job <id> is already in progress for collection <name>; wait for it to complete before refreshing again.` | Wait for the current refresh job to complete. |

## Follow-ups

Once you have refreshed the external collection, you can  perform similarity searches and queries in the external collection as you would in any managed collection, except that collections in a database for Lake-Search must be attached to a Lake-Search for searches and queries. For details, refer to [Create a Lake-Search Cluster](create-lake-search-cluster.md) and its sibling pages.

Before conducting DQL operations, such as search, query, get, and hybrid search, you need to create a session to attach the compute resources of a Lake-Search. For details, refer to [Lake-Search DQL Operations](dql-sessions-external-collection.md).
