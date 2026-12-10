---
title: "DescribeDatabase() | Go"
slug: /go/go/Database-DescribeDatabase
sidebar_label: "DescribeDatabase()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation returns detailed information about a database, including its properties. | Go"
type: docx
token: TA9gd2U0moA7oPx2x9Ocsq8dnud
sidebar_position: 4
keywords: 
  - Zilliz
  - milvus vector database
  - milvus db
  - milvus vector db
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeDatabase
  - gov230
displayed_sidebar: goSidebar

---

# DescribeDatabase()

This operation returns detailed information about a database, including its properties.

```go
func (c *Client) DescribeDatabase(ctx context.Context, option DescribeDatabaseOption, callOptions ...grpc.CallOption) (*entity.Database, error)
```

## Request Syntax\{#request-syntax}

```go
option := milvusclient.NewDescribeDatabaseOption(dbName)

result, err := client.DescribeDatabase(ctx, option)
```

**PARAMETERS:**

- **dbName** (*string*)

    The name of the database.

**RETURN TYPE:**

*entity.Database, error*

**RETURNS:**

The database description including properties. Returns an error if the operation fails.

```go
type Database struct {
    Name       string
    Properties map[string]string
}
```

**PARAMETERS:**

- **Name** (*string*)

    The name of the database.

- **Properties** (*map[string]string*)

    The properties of the database.

**ERROR HANDLING:**

- **error**

    Check `err != nil` for failure details.

## Example\{#example}

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

dbName := `test_db`
cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

db, err := cli.DescribeDatabase(ctx, milvusclient.NewDescribeDatabaseOption(dbName))
if err != nil {
	// handle err
}
log.Println(db)
```
