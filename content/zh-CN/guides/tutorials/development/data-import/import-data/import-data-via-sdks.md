---
title: "通过 SDK 导入 | Cloud"
slug: /import-data-via-sdks
sidebar_label: "通过 SDK 导入"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本节将帮助你了解如何使用 SDK 的 BulkWriter 和 BulkImport API 向 Collection 中导入数据。 | Cloud"
type: origin
token: zh-import-data-via-sdks
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/import-data-via-sdks/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 通过 SDK 导入

本节将帮助你了解如何使用 SDK 的 BulkWriter 和 BulkImport API 向 Collection 中导入数据。

另外，您还可以参考我们的[数据导入指南](./data-import-zero-to-hero)。其中包含了数据准备和数据导入两个部分的内容。

<Admonition type="info" title="说明">

Zilliz Cloud 允许您将数据从任意对象存储导入到任意 Zilliz Cloud 集群，不用考虑托管集群的云服务商。例如，您可以将存储在阿里云上的数据导入到部署在腾讯云上的集群。

但是，Zilliz Cloud 仍旧建议您从与目标集群位于相同云服务商相同云地域的对象存储桶中导入数据，以获得低时延、高稳定的数据操作体验。

</Admonition>

## 安装依赖\{#install-denpendencies}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>

<TabItem value='python'>

在终端中运行以下命令安装 **pymilvus** 和 **minio** 或将它们升级到最新的版本。

```shell
python3 -m pip install --upgrade pymilvus minio
```

</TabItem>

<TabItem value='java'>

- 如您使用 Apache Maven 管理项目, 在项目的 **pom.xml** 文件中添加如下内容：

```java
<dependency>
  <groupId>io.milvus</groupId>
  <artifactId>milvus-sdk-java</artifactId>
  <version>2.4.8</version>
</dependency>
```

- 如您使用 Gradle/Grails 管理项目, 执行如下命令：

```shell
compile 'io.milvus:milvus-sdk-java:2.4.8'
```

</TabItem>

</Tabs>

### 检查已准备数据\{#check-prepared-data}

在您[使用 BulkWriter](./use-bulkwriter) 完成数据准备工作后，你会获得一个路径，指向准备好的数据文件。您可以使用如下代码来检查这些数据文件。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
from minio import Minio

# Third-party constants
YOUR_ACCESS_KEY = "YOUR_ACCESS_KEY"
YOUR_SECRET_KEY = "YOUR_SECRET_KEY"
YOUR_BUCKET_NAME = "YOUR_BUCKET_NAME"
YOUR_REMOTE_PATH = "YOUR_REMOTE_PATH"

client = Minio(
    endpoint="oss-cn-hangzhou.aliyuncs.com",
    # 腾讯云请使用 "cos.ap-beijing-1.myqcloud.com"
    access_key=YOUR_ACCESS_KEY,
    secret_key=YOUR_SECRET_KEY,
    secure=True,
    region='cn-hangzhou'
    # 腾讯云请使用 region='ap-xxx'
)

objects = client.list_objects(
    bucket_name=YOUR_BUCKET_NAME,
    prefix=YOUR_REMOTE_PATH,
    recursive=True
)

print([obj.object_name for obj in objects])

# Output
#
# [
#     "folder/1/claps.npy",
#     "folder/1/id.npy",
#     "folder/1/link.npy",
#     "folder/1/publication.npy",
#     "folder/1/reading_time.npy",
#     "folder/1/responses.npy",
#     "folder/1/title.npy",
#     "folder/1/vector.npy"
# ]
```

</TabItem>

<TabItem value='java'>

```java
import io.minio.MinioClient;
import io.minio.Result;
import io.minio.messages.Item;

import java.util.Iterator;

// Third-party constants
String ACCESS_KEY = "YOUR_ACCESS_KEY";
String SECRET_KEY = "YOUR_SECRET_KEY";
String BUCKET_NAME = "YOUR_BUCKET_NAME";
String REMOTE_PATH = "YOUR_REMOTE_PATH";

MinioClient minioClient = MinioClient.builder()
        .withEndpoint("oss-cn-hangzhou.aliyuncs.com")
        // 腾讯云请使用 "cos.ap-beijing-1.myqcloud.com"
        .credentials(ACCESS_KEY, SECRET_KEY)
        .region('cn-hangzhou') // 腾讯云请使用 ap-xxx
        .build();

Iterable<Result<Item>> results = minioClient.listObjects(
    ListObjectsArgs.builder().bucket(BUCKET_NAME).prefix(REMOTE_PATH).build();
);

while (results.hasNext()) {
    Result<Item> result = results.next();
    System.out.println(result.get().objectName());
}

// Output
// [[1.parquet]]
```

</TabItem>
</Tabs>

### 源文件中的 StructArray 字段 \{#structarray-fields-in-source-files}

不同源文件格式承载 StructArray 字段的方式不同。导入读取器期望以下形态之一：

| 格式 | StructArray 字段形态 |
| --- | --- |
| JSON、JSONL | 字段值为对象列表，每个对象对应一个 Struct 元素，以子字段名为键：`"chunks": [{"text": "...", "section": "index", "emb": [0.1, 0.2]}, ...]`。 |
| CSV | 单元格内容与 JSON 格式中的 JSON 文本相同。导入任务配置的 `nullkey` 或 JSON `null` 表示空的 StructArray 值。 |
| Parquet | 每个 StructArray 字段一列，类型为 `list<struct<...>>`，每个子字段对应一个 struct 子列。标量子字段对应标量子列；向量子字段对应其元素类型的列表，如 `list<float32>`；array 子字段对应 `list<T>` 子列。 |
| NumPy | 不支持。NumPy 文件每个文件只承载一个顶层字段，无法表示 StructArray 字段。包含 StructArray 字段的 Collection 请改用 JSON、CSV 或 Parquet 文件。 |

所有支持格式中的 StructArray 值都遵循以下规则：

- Struct 元素内部使用子字段名，不要使用 `chunks[text]` 这类路径。名为 `chunks[text]` 的扁平列或键会被拒绝。

- Struct 元素本身不能为 null，例如 `[null, {...}]`。整个 StructArray 值只有在该字段可空（nullable）时才能为 null。

- 不属于 Collection 子字段的键或 Parquet 子列（包括已删除的子字段）会被忽略。

- element-nullable 子字段的缺失键或 `null` 值会作为该 Struct 元素的 null 值导入，因此在新增子字段之前写入的文件可以正常导入。其他位置的 `null` 会导致导入失败。对于 array 子字段，`null` 表示空的内层数组；当子字段允许时，内层数组中的 `null` 表示空的内部值。

- 包含 element-nullable 子字段或标量 array 子字段的 Collection 不支持 binlog 导入（如备份恢复）和快照源导入。

使用 PyMilvus 的 BulkWriter 时，请选择支持 StructArray 的输出格式，并调用 `writer.append_row(row)` 逐行写入数据。用 Python 字典 `row` 表示一行数据，用字典列表表示 StructArray 字段中的各个 Struct 元素。对于元素可为空的子字段和可为空的 StructArray 字段，请遵循上述空值规则。

Schema 侧的限制详见 [StructArray 限制](./struct-array-limits)。

## 导入数据\{#import-data}

一旦您的数据和 Collection 准备就绪，您可以通过 Volume 或外部存储（如对象存储桶和块存储 Blob 容器）将数据导入到特定集合中。

### 从 Volume 中导入数据\{#import-data-via-Volume}

如需从 Volume 中导入数据，需要先创建 Volume 并将数据上传至该 Volume 中。在完成这些步骤后，记录文件在 Volume 中的位置，以备调用数据导入接口时使用。更多内容，可以参考[Managed Volume](./managed-volume)。

您可以参考如下代码完成从 Volume 中导入数据的操作。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
from pymilvus.bulk_writer import bulk_import

def cloud_bulkinsert():
    # The value of the URL is fixed.
    # For overseas regions, it is: https://api.cloud.zilliz.com.cn
    # For regions in China, it is: https://api.cloud.zilliz.com.cn
    url = "https://api.cloud.zilliz.com.cn"
    api_key = ""
    cluster_id = "inxx-xxxxxxxxxxxxxxx"
    volume_name = "my-first-volume"
    data_path = "dataPath"

    print(f"\n===================== import files to cloud vectordb ====================")

    resp = bulk_import(
        url=url,
        api_key=api_key,
        cluster_id=cluster_id,
        collection_name='quick_setup',
        volume_name=volume_name,
        data_paths=[[data_path]]
    )
    print(resp.json())

if __name__ == '__main__':
    # # to call cloud bulkinsert api, you need to apply a cloud service from Zilliz Cloud(https://zilliz.com/cloud)
    cloud_bulkinsert()
```

</TabItem>

<TabItem value='java'>

```java
private static String bulkImport() throws InterruptedException {
    /**
     * The value of the URL is fixed.
     */
    String CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com.cn";
    String CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
    String API_KEY = "";
    String VOLUME_NAME = "my-first-volume";
    List<String> DATA_PATH = Lists.newArrayList("dataPath");

    VolumeImportRequest volumeImportRequest = VolumeImportRequest.builder()
            .apiKey(API_KEY)
            .clusterId(CLUSTER_ID).collectionName("quick_setup")
            .volumeName(VOLUME_NAME).dataPaths(Lists.newArrayList(Collections.singleton(DATA_PATH)))
            .build();
    String bulkImportResult = BulkImportUtils.bulkImport(CLOUD_API_ENDPOINT, volumeImportRequest);
    System.out.println(bulkImportResult);

    JsonObject bulkImportObject = new Gson().fromJson(bulkImportResult, JsonObject.class);
    String jobId = bulkImportObject.getAsJsonObject("data").get("jobId").getAsString();
    System.out.println("Create a bulkInert task, job id: " + jobId);
    return jobId;
}

public static void main(String[] args) throws Exception {
    String jobId = bulkImport();
}

// 0f7fe853-d93e-4681-99f2-4719c63585cc
```

</TabItem>
</Tabs>

### 从外部存储中导入数据\{#import-data-via-external-storage}

在待导入数据和 Collection 都准备就绪后，可以使用如下脚本将数据从外部存储导入到指定 Collection。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
from pymilvus.bulk_writer import bulk_import

# Bulk-import your data from the prepared data files
CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com.cn"
CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx"
API_KEY = ""
STORAGE_URL = ""
ACCESS_KEY = ""
SECRET_KEY = ""

res = bulk_import(
    url="api.cloud.zilliz.com.cn",
    api_key=API_KEY,
    object_url=OBJECT_URL,
    access_key=ACCESS_KEY,
    secret_key=SECRET_KEY,
    cluster_id=CLUSTER_ID, # Zilliz Cloud 集群 ID，如 "in01-xxxxxxxxxxxxxxx"
    collection_name=COLLECTION_NAME
)

print(res.json())

# Output
#
# {
#     "code": 200,
#     "data": {
#         "jobId": "9d0bc230-6b99-4739-a872-0b91cfe2515a"
#     }
# }
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.bulkwriter.response.BulkImportResponse;

private static String bulkImport() throws InterruptedException {
    /**
     * The value of the URL is fixed.
     */
    String CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com.cn";
    String CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
    String API_KEY = "";
    String STORAGE_URL = "";
    String ACCESS_KEY = "";
    String SECRET_KEY = "";

    CloudImportRequest cloudImportRequest = CloudImportRequest.builder()
            .apiKey(API_KEY)
            .clusterId(CLUSTER_ID)
            .collectionName("quick_setup")
            .objectUrl(STORAGE_URL)
            .accessKey(ACCESS_KEY)
            .secretKey(SECRET_KEY)
            .build();
    String bulkImportResult = BulkImport.bulkImport(CLOUD_API_ENDPOINT, cloudImportRequest);
    System.out.println(bulkImportResult);

    JsonObject bulkImportObject = new Gson().fromJson(bulkImportResult, JsonObject.class);
    String jobId = bulkImportObject.getAsJsonObject("data").get("jobId").getAsString();
    System.out.println("Create a bulkInert task, job id: " + jobId);
    return jobId;
}

public static void main(String[] args) throws Exception {
    String jobId = bulkImport();
}

// 0f7fe853-d93e-4681-99f2-4719c63585cc
```

</TabItem>
</Tabs>

<Admonition type="info" title="说明">

为了保证数据导入成功，请确认当前 Collection 下正在运行或待运行的任务数量不大于 10,000 条。

</Admonition>

### 使用幂等键重试导入请求\{#retry-an-import-request-with-an-idempotency-key}

如果提交导入请求后连接中断或请求超时，即使您没有收到任务 ID，服务端也可能已经创建了导入任务。请先[查看导入任务列表](#list-all-import-jobs)。如果已找到目标任务，请使用其 ID [查看批量导入进度](#check-import-progress)，无需再次提交。

您可以在请求头中设置可选的 `Idempotency-Key`。在保留窗口内，使用相同的键重试同一请求时，服务端会返回首次请求创建的任务，而不会创建新任务。即使原任务已失败，命中该记录也不会重新运行任务，重试仅查询原任务的状态，不会再次执行导入。

- 每次独立导入使用一个新键。重试同一次导入时，请使用原来的键，并保持目标集群、Collection、源文件和其他请求参数不变。请勿用同一个键导入另一批数据。
- 服务端按目标集群、数据库和 Collection 区分去重记录，并默认保留 24 小时，从首次使用该键的请求起算。对不同的集群、数据库或 Collection 复用同一个键会创建新的去重记录，删除并重新创建同名 Collection 后同理。
- 保留窗口过期后，原去重记录将被清理，此时复用原键会创建新任务。如需重新运行已失败的任务，请使用新的键提交。

以下示例从外部对象存储导入数据。首次提交前，请在终端中执行一次 `export IMPORT_KEY="$(uuidgen)"`，将生成的键与本次导入的参数一起保存。建议使用不超过 256 字节的可打印 ASCII 字符。重试时，请将 `IMPORT_KEY` 设为已保存的值，不要重新生成。

请设置所需的环境变量，选择以下一种方式提交请求。每次执行示例只会提交一次请求。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

Python 示例需要 PyMilvus 3.0.3 或更高版本。如果已记录首次返回的任务 ID，可将其保存到环境变量 `FIRST_JOB_ID` 中，供重试时比较。

```python
import os

from pymilvus.bulk_writer import IDEMPOTENCY_KEY_HEADER, bulk_import

key = os.environ["IMPORT_KEY"]
if not key.strip():
    raise ValueError("IMPORT_KEY must not be empty")

response = bulk_import(
    url="https://api.cloud.zilliz.com.cn",
    api_key=os.environ["API_KEY"],
    cluster_id=os.environ["CLUSTER_ID"],
    collection_name="medium_articles",
    object_url=os.environ["STORAGE_URL"],
    access_key=os.environ["ACCESS_KEY"],
    secret_key=os.environ["SECRET_KEY"],
    headers={IDEMPOTENCY_KEY_HEADER: key},
)
job_id = str(response.json()["data"]["jobId"])
print("Job ID:", job_id)

first_job_id = os.getenv("FIRST_JOB_ID")
if first_job_id and job_id != first_job_id:
    raise RuntimeError("Different job IDs. Stop retrying and contact support.")
```

</TabItem>
<TabItem value='bash'>

请将请求体中的占位符替换为实际值。

```bash
curl --request POST \
  --url "https://api.cloud.zilliz.com.cn/v2/vectordb/jobs/import/create" \
  --header "Authorization: Bearer ${API_KEY:?Set API_KEY}" \
  --header "Idempotency-Key: ${IMPORT_KEY:?Set IMPORT_KEY}" \
  --header "Content-Type: application/json" \
  --data-raw '{
    "clusterId": "YOUR_CLUSTER_ID",
    "collectionName": "medium_articles",
    "objectUrl": "YOUR_OBJECT_URL",
    "accessKey": "YOUR_ACCESS_KEY",
    "secretKey": "YOUR_SECRET_KEY"
  }'
```

请保存响应中的 `data.jobId`。如果已有首次请求返回的任务 ID，请比较两个 ID。

</TabItem>
</Tabs>

如果您使用的 SDK 不支持设置自定义请求头，可以直接调用[创建导入任务](/reference/restful/create-import-jobs-v2)接口。

在保留窗口内，使用同一个键的多次提交都应返回相同的任务 ID。如果发现不同的任务 ID，请停止重试，并向 Zilliz Cloud 技术支持团队提供以下信息：

- 两次请求的发送时间和时区。
- 两次请求分别返回的任务 ID。
- SDK 版本。如果使用 PyMilvus，可执行 `pip show pymilvus` 查看版本。
- 已移除 API Key、对象存储访问凭证等敏感信息的请求参数。

### 查看批量导入进度\{#check-import-progress}

可通过以下代码查看批量导入进度：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
import json
from pymilvus.bulk_writer import get_import_progress

## Zilliz Cloud constants
CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com.cn"
CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx"
API_KEY = ""

# Get bulk-insert job progress
resp = get_import_progress(
    api_key=API_KEY,
    url=CLOUD_API_ENDPOINT,
    cluster_id=CLUSTER_ID,
    job_id="job-01fa0e5d42cjxudhpuehyp",
)

print(json.dumps(resp.json(), indent=4))
```

</TabItem>

<TabItem value='java'>

```java
private static void getImportProgress(String jobId) {
    /**
     * The value of the URL is fixed.
     */
    String CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com.cn";
    String CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
    String API_KEY = "";

    CloudDescribeImportRequest request = CloudDescribeImportRequest.builder()
        .apiKey(API_KEY)
        .clusterId(CLUSTER_ID)
        .jobId(jobId)
        .build();
    String getImportProgressResult = BulkImport.getImportProgress(CLOUD_API_ENDPOINT, request);
    System.out.println("Get import progress, result: " + getImportProgressResult);
}

public static void main(String[] args) throws Exception {
    getImportProgress("job-xxxx");
}
```

</TabItem>
</Tabs>

### 列出所有批量导入任务\{#list-all-import-jobs}

您还可以调用 ListImportJobs API 来了解其它批量导入任务的运行情况：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
import json
from pymilvus.bulk_writer import list_import_jobs

## Zilliz Cloud constants
CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com.cn"
CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx"
API_KEY = ""

# List bulk-insert jobs
resp = list_import_jobs(
    api_key=API_KEY,
    url=CLOUD_API_ENDPOINT,
    cluster_id=CLUSTER_ID
)

print(json.dumps(resp.json(), indent=4))
```

</TabItem>

<TabItem value='java'>

```java
private static void listImportJobs() {
    /**
     * The value of the URL is fixed.
     */
    String CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com.cn";
    String CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
    String API_KEY = "";

    CloudListImportJobsRequest listImportJobsRequest = CloudListImportJobsRequest.builder()
            .apiKey(API_KEY)
            .clusterId(CLUSTER_ID).build();
    String listImportJobsResult = BulkImport.listImportJobs(CLOUD_API_ENDPOINT, listImportJobsRequest);
    System.out.println(listImportJobsResult);
}

public static void main(String[] args) throws Exception {
    listImportJobs();
}
```

</TabItem>
</Tabs>

## 常见问题 \{#faq}

**使用 External Volume 与直接从外部存储中导入数据有何不同？**

两种方式都允许您从外部的云服务对象存储中导入数据。不同之处在于：

-  External Volume 通过[存储集成](./integrate-with-alibaba-cloud-oss)来管理凭证。凭证只需配置一次，即可在多个 Volume 和操作中复用。数据工程师无需直接接触云存储密钥。

- 直接从外部存储导入时，需要在每次导入请求中提供凭证（access key、secret key）。这种方式更适合一次性导入，但不具备凭证隔离和复用能力。

## 推荐阅读\{#related-topics}

- [支持的对象存储](./data-import-storage-options)

- [支持的数据格式](./data-import-format-options)

- [使用 BulkWriter](./use-bulkwriter)

- [通过 Web 控制台导入](./import-data-on-web-ui)

- [通过 RESTful API 导入](./import-data-via-restful-api)
