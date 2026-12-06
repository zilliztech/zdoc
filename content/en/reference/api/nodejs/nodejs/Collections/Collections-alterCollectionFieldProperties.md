---
title: "alterCollectionFieldProperties() | Node.js"
slug: /node/node/Collections-alterCollectionFieldProperties
sidebar_label: "alterCollectionFieldProperties()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation modifies the properties of a specified collection field. | Node.js"
type: docx
token: RQH5dhSenoDGjYxyBb2c3n1rnie
sidebar_position: 2
keywords: 
  - DiskANN
  - Sparse vector
  - Vector Dimension
  - ANN Search
  - zilliz
  - zilliz cloud
  - cloud
  - alterCollectionFieldProperties()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# alterCollectionFieldProperties()

This operation modifies the properties of a specified collection field.

```javascript
await milvusClient.alterCollectionFieldProperties(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.alterCollectionFieldProperties({
   db_name?: string
   collection_name: string,
   field_name: string,
   properties: Properties,
   timeout?: number
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database that holds the target collection.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of the target collection.

- **field_name** (*string*) -

    **[REQUIRED]**

    The name of the target field name.

- **properties** (*Properties*) -

    **[REQUIRED]**

    The properties to change and their expected values in a TypeScript **Record**. Possible values are as follows:

    - **max_length** (*number*) -

        The maximum byte length for strings allowed to be inserted. Note that multibyte characters (e.g., Unicode characters) may occupy more than one byte each, so ensure the byte length of inserted strings does not exceed the specified limit. Value range: [1, 65,535].

        This is mandatory for a **DataType.VARCHAR** field. See [DataType](./Collections-DataType).

    - **max_capacity** (*number*) -

        The number of elements in an Array field value.

        This is mandatory for a **DataType.ARRAY** field. See [DataType](./Collections-DataType).

    - **mmap.enabled** (*boolean*) -

        Whether Milvus maps the field data into memory instead of fully loading it. For details, refer to MMap-enabled Data Storage.

- **timeout** (*number*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database that holds the target collection.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the target collection.

- **field_name** (*string*)

    **[REQUIRED]**

    The name of the target field name.

- **properties** (*Properties*)

    **[REQUIRED]**

    The properties to change and their expected values in a TypeScript **Record**. Possible values are as follows:

    - **max_length** (*number*)

        The maximum byte length for strings allowed to be inserted. Note that multibyte characters (e.g., Unicode characters) may occupy more than one byte each, so ensure the byte length of inserted strings does not exceed the specified limit. Value range: [1, 65,535].

        This is mandatory for a **DataType.VARCHAR** field. See [DataType](./Collections-DataType).

    - **max_capacity** (*number*)

        The number of elements in an Array field value.

        This is mandatory for a **DataType.ARRAY** field. See [DataType](./Collections-DataType).

    - **mmap.enabled** (*boolean*)

        Whether Milvus maps the field data into memory instead of fully loading it. For details, refer to MMap-enabled Data Storage.

- **timeout** (*number*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise\<ResStatus\>*

This method returns a promise that resolves to a **ResStatus** object.

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **code** (*number*) -

    A code that indicates the operation result. It remains **0** if this operation succeeds.

- **error_code** (*string* | *number*) -

    An error code that indicates an occurred error. It remains **Success** if this operation succeeds. 

- **reason** (*string*) - 

    The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    A code that indicates the operation result. It remains **0** if this operation succeeds.

- **error_code** (*string* | *number*)

    An error code that indicates an occurred error. It remains **Success** if this operation succeeds. 

- **reason** (*string*)

    The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

</NextChannel>

**EXCEPTIONS:**

- **Error**

    This exception is raised when any error occurs during this operation.

## Example\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterCollectionFieldProperties({
  collection_name: 'my-collection',
  field_name: 'my-field',
  properties: {"mmap.enabled": true}
});
```
