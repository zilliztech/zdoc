---
title: "権限グループを作成する | BYOC"
slug: /cluster-privileges
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "権限の付与を効率化するには、複数の権限を権限グループにまとめることをお勧めします。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-cluster-privileges
sidebar_label: "クラスターの権限と権限グループ"
sidebar_position: 2
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/adminGuide/privilege_group.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 権限グループを作成する

権限の付与を効率化するには、複数の権限を権限グループにまとめることをお勧めします。

## 権限グループと権限の違い\{#privilege-group-vs-privileges}

権限グループは、複数の権限で構成されます。

![権限グループの図解](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/8a0f65a1c0acce5084a60dfa766f91c39380db928e94a29055430aa1e543592b.png)

上の図に示すように、ロールに 3つの異なる権限を付与する必要があるとします。

- 権限グループを使用しない場合は、権限を 3 回付与する必要があります。

- 権限グループを使用する場合は、権限グループを作成し、その権限グループに 3つの権限を追加して、ロール A に権限グループを付与するだけで済みます。

権限グループを使用すると、複数の権限をロールに一括で付与できます。

## 組み込み権限グループ\{#built-in-privilege-groups}

Zilliz Cloud では、コレクション、データベース、クラスターレベルの合計9つの組み込み権限グループを提供しており、[ロールを作成する](./cluster-roles)ときに直接付与できます。

<Admonition type="info" icon="📘" title="Notes">

3つのレベルの組み込み権限グループにはカスケード関係はありません。クラスターレベルで権限グループを設定しても、そのインスタンス配下のすべてのデータベースとコレクションに権限が自動的に設定されるわけではありません。データベースレベルとコレクションレベルの権限は手動で設定する必要があります。

</Admonition>

## コレクションレベルの権限グループ\{#collection-level-privilege-groups}

- **CollectionReadOnly (COLL_RO)**: コレクションデータを読み取る権限が含まれます。

- **CollectionReadWrite (COLL_RW)**: コレクションデータの読み取りと書き込みを行う権限が含まれます。

- **CollectionAdmin (COLL_ADMIN)**: コレクションデータの読み取りと書き込み、およびコレクションの管理を行う権限が含まれます。

次の表は、コレクションレベルで 3つの組み込み権限グループに含まれる具体的な権限を示しています。

| **権限** | **CollectionReadOnly** | **CollectionReadWrite** | **CollectionAdmin** |
| --- | --- | --- | --- |
| Query | ✔️ | ✔️ | ✔️ |
| Search | ✔️ | ✔️ | ✔️ |
| IndexDetail | ✔️ | ✔️ | ✔️ |
| GetFlushState | ❌ | ✔️ | ✔️ |
| GetLoadState | ✔️ | ✔️ | ✔️ |
| GetLoadingProgress | ✔️ | ✔️ | ✔️ |
| HasPartition | ✔️ | ✔️ | ✔️ |
| ShowPartitions | ✔️ | ✔️ | ✔️ |
| ListAliases | ✔️ | ✔️ | ✔️ |
| DescribeCollection | ✔️ | ✔️ | ✔️ |
| DescribeAlias | ✔️ | ✔️ | ✔️ |
| GetStatistics | ✔️ | ✔️ | ✔️ |
| CreateIndex | ❌ | ✔️ | ✔️ |
| DropIndex | ❌ | ✔️ | ✔️ |
| CreatePartition | ❌ | ✔️ | ✔️ |
| DropPartition | ❌ | ✔️ | ✔️ |
| Load | ✔️ | ✔️ | ✔️ |
| Release | ❌ | ✔️ | ✔️ |
| Insert | ❌ | ✔️ | ✔️ |
| Delete | ❌ | ✔️ | ✔️ |
| Upsert | ❌ | ✔️ | ✔️ |
| Import | ❌ | ✔️ | ✔️ |
| Flush | ❌ | ✔️ | ✔️ |
| Compaction | ❌ | ❌ | ✔️ |
| LoadBalance | ❌ | ✔️ | ✔️ |
| CreateAlias | ❌ | ✔️ | ✔️ |
| DropAlias | ❌ | ✔️ | ✔️ |
| AddCollectionField | ❌ | ✔️ | ✔️ |

## データベースレベルの権限グループ\{#database-level-privilege-groups}

- **DatabaseReadOnly (DB_RO)**: データベースデータを読み取る権限が含まれます。

- **DatabaseReadWrite (DB_RW)**: データベースデータの読み取りと書き込みを行う権限が含まれます。

- **DatabaseAdmin (DB_Admin)**: データベースデータの読み取りと書き込み、およびデータベースの管理を行う権限が含まれます。

次の表は、データベースレベルで 3つの組み込み権限グループに含まれる具体的な権限を示しています。

| **権限** | **DatabaseReadOnly** | **DatabaseReadWrite** | **DatabaseAdmin** |
| --- | --- | --- | --- |
| ShowCollections | ✔️ | ✔️ | ✔️ |
| DescribeDatabase | ✔️ | ✔️ | ✔️ |
| CreateCollection | ❌ | ✔️ | ✔️ |
| DropCollection | ❌ | ✔️ | ✔️ |
| AlterDatabase | ❌ | ❌ | ❌ |

## クラスターレベルの権限グループ\{#cluster-level-privilege-groups}

- **ClusterReadOnly (Cluster_RO)**: インスタンスデータを読み取る権限が含まれます。

- **ClusterReadWrite (Cluster_RW)**: インスタンスデータの読み取りと書き込みを行う権限が含まれます。

- **ClusterAdmin (Cluster_Admin)**: インスタンスデータの読み取りと書き込み、およびインスタンスの管理を行う権限が含まれます。

次の表は、クラスターレベルで 3つの組み込み権限グループに含まれる具体的な権限を示しています。

| **権限** | **ClusterReadOnly** | **ClusterReadWrite** | **ClusterAdmin** |
| --- | --- | --- | --- |
| ListDatabases | ✔️ | ✔️ | ✔️ |
| RenameCollection | ❌ | ✔️ | ✔️ |
| CreateOwnership | ❌ | ❌ | ✔️ |
| UpdateUser | ❌ | ❌ | ✔️ |
| DropOwnership | ❌ | ❌ | ✔️ |
| SelectOwnership | ❌ | ❌ | ✔️ |
| ManageOwnership | ❌ | ❌ | ✔️ |
| SelectUser | ❌ | ❌ | ✔️ |
| BackupRBAC | ❌ | ❌ | ❌ |
| RestoreRBAC | ❌ | ❌ | ❌ |
| CreateResourceGroup | ❌ | ❌ | ❌ |
| DropResourceGroup | ❌ | ❌ | ❌ |
| UpdateResourceGroups | ❌ | ❌ | ❌ |
| DescribeResourceGroup | ❌ | ❌ | ❌ |
| ListResourceGroups | ❌ | ❌ | ❌ |
| TransferNode | ❌ | ❌ | ❌ |
| TransferReplica | ❌ | ❌ | ❌ |
| CreateDatabase | ❌ | ✔️ | ✔️ |
| DropDatabase | ❌ | ✔️ | ✔️ |
| FlushAll | ❌ | ❌ | ❌ |
| CreatePrivilegeGroup | ❌ | ❌ | ❌ |
| DropPrivilegeGroup | ❌ | ❌ | ❌ |
| ListPrivilegeGroups | ✔️ | ✔️ | ✔️ |
| OperatePrivilegeGroup | ❌ | ❌ | ❌ |

## カスタム権限グループ | PRIVATE\{#custom-privilege-groups}

<Admonition type="info" icon="📘" title="Notes">

これは **Private Preview** の機能です。この機能を利用するには、[サポートチケットを作成](http://support.zilliz.com) して、有効化を依頼してください。

</Admonition>

権限グループを作成し、その権限グループに権限を追加できます。

### 権限グループを作成します。\{#create-a-privilege-group}

次の例では、`privilege_group_1` という名前の権限グループを作成する方法を示します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
)

client.create_privilege_group(group_name='privilege_group_1')
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.rbac.request.CreatePrivilegeGroupReq;
import io.milvus.v2.service.rbac.request.AddPrivilegesToGroupReq;
import java.util.Arrays;
import io.milvus.v2.service.rbac.request.RemovePrivilegesFromGroupReq;
import java.util.Collections;
import io.milvus.v2.service.rbac.PrivilegeGroup;
import io.milvus.v2.service.rbac.request.ListPrivilegeGroupsReq;
import io.milvus.v2.service.rbac.response.ListPrivilegeGroupsResp;
import java.util.List;
import io.milvus.v2.service.rbac.request.DropPrivilegeGroupReq;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);

client.createPrivilegeGroup(CreatePrivilegeGroupReq.builder()
        .groupName("privilege_group_1")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

err = client.CreatePrivilegeGroup(ctx, milvusclient.NewCreatePrivilegeGroupOption("privilege_group_1"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
let client = ClientV2::new(
    &ConnectConfig::new()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN"),
)
.await?;

client
    .create_privilege_group(
        CreatePrivilegeGroupRequest::builder()
            .group_name("privilege_group_1")
            .build()?,
    )

    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include <iostream>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->CreatePrivilegeGroup(milvus::CreatePrivilegeGroupRequest().WithGroupName("privilege_group_1"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
  address: 'YOUR_CLUSTER_ENDPOINT',
  token: 'YOUR_CLUSTER_TOKEN',
});

await client.createPrivilegeGroup({
  group_name: 'privilege_group_1',
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Rbac;
using Milvus.Client.V2.Responses.Rbac;
using Milvus.Client.V2;

var config = new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT"
};
using var client = new MilvusClientV2(config);

await client.ConnectAsync();

await client.CreatePrivilegeGroupAsync(new CreatePrivilegeGroupReq
{
    GroupName = "privilege_group_1"
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/privilege_groups/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "privilegeGroupName":"privilege_group_1"
}'
```

</TabItem>

</Tabs>

### 権限グループに権限を追加する\{#add-privileges-to-a-privilege-group}

次の例では、作成したばかりの権限グループ `privilege_group_1` に権限 `Query` と `Search` を追加する方法を示します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.add_privileges_to_group(group_name='privilege_group_1', privileges=['Query', 'Search'])
```

</TabItem>

<TabItem value='java'>

```java
client.addPrivilegesToGroup(AddPrivilegesToGroupReq.builder()
        .groupName("privilege_group_1")
        .privileges(Arrays.asList("Query", "Search"))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
privileges := []string{"Query", "Search"}
err = client.AddPrivilegesToGroup(ctx, milvusclient.NewAddPrivilegesToGroupOption("privilege_group_1", privileges...))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .add_privileges_to_group(
        AddPrivilegesToGroupRequest::builder()
            .group_name("privilege_group_1")
            .privileges(["Query", "Search"])
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
auto status = client->AddPrivilegesToGroup(milvus::AddPrivilegesToGroupRequest()
                                              .WithGroupName("privilege_group_1")
                                              .WithPrivileges({"Query", "Search"}));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.addPrivilegesToGroup({
  group_name: "privilege_group_1",
  privileges: ["Query", "Search"],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
await client.AddPrivilegesToGroupAsync(new AddPrivilegesToGroupReq
{
    GroupName = "privilege_group_1",
    Privileges = ["Query", "Search"]
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/privilege_groups/add_privileges_to_group" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "privilegeGroupName":"privilege_group_1",
    "privileges":["Query", "Search"]
}'
```

</TabItem>

</Tabs>

### 権限グループから権限を削除する\{#remove-privileges-from-a-privilege-group}

次の例では、権限グループ `privilege_group_1` から権限 `Search` を削除する方法を示します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.remove_privileges_from_group(group_name='privilege_group_1', privileges=['Search'])
```

</TabItem>

<TabItem value='java'>

```java
client.removePrivilegesFromGroup(RemovePrivilegesFromGroupReq.builder()
        .groupName("privilege_group_1")
        .privileges(Collections.singletonList("Search"))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
err = client.RemovePrivilegesFromGroup(ctx, milvusclient.NewRemovePrivilegesFromGroupOption("privilege_group_1", []string{"Search"}...))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .remove_privileges_from_group(
        RemovePrivilegesFromGroupRequest::builder()
            .group_name("privilege_group_1")
            .privileges(["Search"])
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
auto status = client->RemovePrivilegesFromGroup(milvus::RemovePrivilegesFromGroupRequest()
                                                    .WithGroupName("privilege_group_1")
                                                    .WithPrivileges({"Search"}));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.removePrivilegesFromGroup({
  group_name: "privilege_group_1",
  privileges: ["Search"],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
await client.RemovePrivilegesFromGroupAsync(new RemovePrivilegesFromGroupReq
{
    GroupName = "privilege_group_1",
    Privileges = ["Search"]
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/privilege_groups/remove_privileges_from_group" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "privilegeGroupName":"privilege_group_1",
    "privileges":["Search"]
}'
```

</TabItem>

</Tabs>

### 権限グループの一覧表示\{#list-privilege-groups}

次の例では、既存のすべての権限グループを一覧表示する方法を示します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.list_privilege_groups()
```

</TabItem>

<TabItem value='java'>

```java
ListPrivilegeGroupsResp resp = client.listPrivilegeGroups(ListPrivilegeGroupsReq.builder()
        .build());
List<PrivilegeGroup> groups = resp.getPrivilegeGroups();
```

</TabItem>

<TabItem value='go'>

```go
groups, err := client.ListPrivilegeGroups(ctx, milvusclient.NewListPrivilegeGroupsOption())
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
for _, group := range groups {
    fmt.Println(group.GroupName, group.Privileges)
}
```

</TabItem>

<TabItem value='rust'>

```rust
let resp = client
    .list_privilege_groups(ListPrivilegeGroupsRequest::builder().build()?)
    .await?;
for group in resp.groups() {
    println!("{}: {:?}", group.get_group_name(), group.get_privileges());
}
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::ListPrivilegeGroupsResponse resp;
auto status = client->ListPrivilegeGroups(milvus::ListPrivilegeGroupsRequest(), resp);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.listPrivilegeGroups();
```

</TabItem>

<TabItem value='csharp'>

```csharp
ListPrivilegeGroupsResp resp = await client.ListPrivilegeGroupsAsync(new ListPrivilegeGroupsReq());
foreach (PrivilegeGroupInfo group in resp.Groups)
{
    Console.WriteLine(group.GroupName);
}
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/privilege_groups/list" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{}'
```

</TabItem>

</Tabs>

出力例は以下の通りです。

```bash
PrivilegeGroupItem: <privilege_group:privilege_group_1>, <privileges:('Search', 'Query')>
```


### 権限グループを削除します。\{#drop-a-privilege-group}

次の例では、権限グループ `privilege_group_1` を削除する方法を示します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.drop_privilege_group(group_name='privilege_group_1')
```

</TabItem>

<TabItem value='java'>

```java
client.dropPrivilegeGroup(DropPrivilegeGroupReq.builder()
        .groupName("privilege_group_1")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
err = client.DropPrivilegeGroup(ctx, milvusclient.NewDropPrivilegeGroupOption("privilege_group_1"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .drop_privilege_group(
        DropPrivilegeGroupRequest::builder()
            .group_name("privilege_group_1")
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
auto status = client->DropPrivilegeGroup(milvus::DropPrivilegeGroupRequest().WithGroupName("privilege_group_1"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.dropPrivilegeGroup({group_name: 'privilege_group_1'});
```

</TabItem>

<TabItem value='csharp'>

```csharp
await client.DropPrivilegeGroupAsync(new DropPrivilegeGroupReq
{
    GroupName = "privilege_group_1"
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/privilege_groups/drop" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "privilegeGroupName":"privilege_group_1"
}'
```

</TabItem>

</Tabs>

## すべての権限\{#all-privileges}

Zilliz Cloud で利用可能なすべての権限は次のとおりです。

以下に示す権限を含む独自の権限グループを作成する場合、または権限を持つカスタムロールを作成する場合は、[お問い合わせください](http://support.zilliz.com)。

### データベース権限\{#database-privileges}

| **権限** | **説明** |
| --- | --- |
| ListDatabases | 現在のインスタンス内のすべてのデータベースを表示します。 |
| DescribeDatabase | データベースの詳細を表示します。 |
| CreateDatabase | データベースを作成します。 |
| DropDatabase | データベースを削除します。 |
| AlterDatabase | データベースのプロパティを変更します。 |

### コレクション権限\{#collection-privileges}

| **権限** | **説明** |
| --- | --- |
| GetFlushState | コレクションのフラッシュ操作のステータスを確認します。 |
| GetLoadState | コレクションのロードステータスを確認します。 |
| GetLoadingProgress | コレクションのロード進行状況を確認します。 |
| ShowCollections | コレクション権限を持つすべてのコレクションを表示します。 |
| ListAliases | コレクションのすべてのエイリアスを表示します。 |
| DescribeCollection | コレクションの詳細を表示します。 |
| DescribeAlias | エイリアスの詳細を表示します。 |
| GetStatistics | コレクションの統計情報を取得します（例：コレクション内のエンティティ数）。 |
| CreateCollection | コレクションを作成します。 |
| DropCollection | コレクションを削除します。 |
| Load | コレクションをロードします。 |
| Release | コレクションをリリースします。 |
| Flush | コレクション内のすべてのエンティティをシールドセグメントに永続化します。フラッシュ操作の後に挿入されたエンティティは、新しいセグメントに格納されます。 |
| Compaction | Compaction を手動でトリガーします。 |
| RenameCollection | コレクションの名前を変更します。 |
| CreateAlias | コレクションのエイリアスを作成します。 |
| DropAlias | コレクションのエイリアスを削除します。 |
| FlushAll | データベース内のすべてのコレクションをフラッシュします。 |
| AddCollectionField | 既存のコレクションにフィールドを追加します。 |

### パーティション権限\{#partition-privileges}

| **権限** | **説明** |
| --- | --- |
| HasPartition | パーティションが存在するかどうかを確認します。 |
| ShowPartitions | コレクション内のすべてのパーティションを表示します。 |
| CreatePartition | パーティションを作成します。 |
| DropPartition | パーティションを削除します。 |

### インデックス権限\{#index-privileges}

| **権限** | **説明** |
| --- | --- |
| IndexDetail | インデックスの詳細を表示します。 |
| CreateIndex | インデックスを作成します。 |
| DropIndex | インデックスを削除します。 |

### リソース管理権限\{#resource-management-privileges}

| **権限** | **説明** |
| --- | --- |
| LoadBalance | ロードバランスを実現します。 |
| CreateResourceGroup | リソースグループを作成します。 |
| DropResourceGroup | リソースグループを削除します。 |
| UpdateResourceGroups | リソースグループを更新します。 |
| DescribeResourceGroup | リソースグループの詳細を表示します。 |
| ListResourceGroups | 現在のインスタンスのすべてのリソースグループを表示します。 |
| TransferNode | リソースグループ間でノードを転送します。 |
| TransferReplica | リソースグループ間でレプリカを転送します。 |
| BackupRBAC | 現在のインスタンス内のすべての RBAC 関連操作のバックアップを作成します。 |
| RestoreRBAC | 現在のインスタンス内のすべての RBAC 関連操作のバックアップを復元します。 |

### エンティティ権限\{#entity-privileges}

| **権限** | **説明** |
| --- | --- |
| Query | クエリを実行します。 |
| Search | 検索を実行します。 |
| Insert | エンティティを挿入します。 |
| Delete | エンティティを削除します。 |
| Upsert | エンティティをアップサートします。 |
| Import | エンティティを一括挿入またはインポートします。 |

### RBAC 権限\{#rbac-privileges}

| **権限** | **説明** |
| --- | --- |
| CreateOwnership | ユーザーまたはロールを作成します。 |
| UpdateUser | ユーザーのパスワードを更新します。 |
| DropOwnership | ユーザーのパスワードまたはロールを削除します。 |
| SelectOwnership | 特定のロールが付与されているすべてのユーザーを表示します。 |
| ManageOwnership | ユーザーまたはロールを管理するか、ユーザーにロールを付与します。 |
| SelectUser | ユーザーに付与されているすべてのロールを表示します。 |
| CreatePrivilegeGroup | 権限グループを作成します。 |
| DropPrivilegeGroup | 権限グループを削除します。 |
| ListPrivilegeGroups | 現在のインスタンス内のすべての権限グループを表示します。 |
| OperatePrivilegeGroup | 権限グループに権限を追加、または権限グループから権限を削除します。 |
