## All privileges

The followings are all the privileges available on Zilliz Cloud.

If you need to create your own privilege group with the privileges listed below or create custom roles with privileges, please [contact us](http://support.zilliz.com).

### Database privileges

| **Privilege** | **Description** |
| --- | --- |
| ListDatabases | View all databases in the current instance |
| DescribeDatabase | View the details of a database |
| CreateDatabase | Create a database |
| DropDatabase | Drop a database |
| AlterDatabase | Modify the properties of a database |

### Collection privileges

| **Privilege** | **Description** |
| --- | --- |
| GetFlushState | Check the status of the collection flush operation |
| GetLoadState | Check the load status of a collection |
| GetLoadingProgress | Check the loading progress of a collection |
| ShowCollections | View all collections with collection privileges |
| ListAliases | View all aliases of a collection |
| DescribeCollection | View the details of a collection |
| DescribeAlias | View the details of an alias |
| GetStatistics | Obtain the statistics of a collection (eg. The number of entities in a collection) |
| CreateCollection | Create a collection |
| DropCollection | Drop a collection |
| Load | Load a collection |
| Release | Release a collection |
| Flush | Persist all entities in a collection to a sealed segment. Any entity inserted after the flush operation will be stored in a new segment. |
| Compaction | Manually trigger compaction |
| RenameCollection | Rename a collection |
| CreateAlias | Create an alias for a collection |
| DropAlias | Drop the alias of a collection |
| FlushAll | Flush all collections in a database |
| AddCollectionField | Add a field to an existing collection |

### Partition privileges

| **Privilege** | **Description** |
| --- | --- |
| HasPartition | Check whether a partition exists |
| ShowPartitions | View all partitions in a collection |
| CreatePartition | Create a partition |
| DropPartition | Drop a partition |

### Index privileges

| **Privilege** | **Description** |
| --- | --- |
| IndexDetail | View the details of an index |
| CreateIndex | Create an index |
| DropIndex | Drop an index |

### Resource management privileges

| **Privilege** | **Description** |
| --- | --- |
| LoadBalance | Achieve load balance |
| CreateResourceGroup | Create a resource group |
| DropResourceGroup | Drop a resource group |
| UpdateResourceGroups | Update a resource group |
| DescribeResourceGroup | View the details of a resource group |
| ListResourceGroups | View all resource groups of the current instance |
| TransferNode | Transfer nodes between resource groups |
| TransferReplica | Transfer replicas between resource groups |
| BackupRBAC | Create a backup for all RBAC related operations in the current instance |
| RestoreRBAC | Restore a backup of all RBAC related operations in the current instance |

### Entity privileges

| **Privilege** | **Description** |
| --- | --- |
| Query | Conduct a query |
| Search | Conduct a search |
| Insert | Insert entities |
| Delete | Delete entities |
| Upsert | Upsert entities |
| Import | Bulk insert or import entities |

### RBAC privileges

| **Privilege** | **Description** |
| --- | --- |
| CreateOwnership | Create a user or a role |
| UpdateUser | Update the password of a user |
| DropOwnership | Drop a user password or a role |
| SelectOwnership | View all users that are granted a specific role |
| ManageOwnership | Manage a user or a role or grant a role to a user |
| SelectUser | View all roles granted to a user |
| CreatePrivilegeGroup | Create a privilege group |
| DropPrivilegeGroup | Drop a privilege group |
| ListPrivilegeGroups | View all privilege groups in the current instance |
| OperatePrivilegeGroup | Add privileges to or remove privileges from a privilege group |
