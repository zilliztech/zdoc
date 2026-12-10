---
title: "Alias | Go"
slug: /go/go/Collection-Alias
sidebar_label: "Alias"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "Represents a collection alias with its associated database and collection name. | Go"
type: docx
token: GwIxdz90jojeBNx965VcTJHnnFd
sidebar_position: 2
keywords: 
  - Chroma vector database
  - nlp search
  - hallucinations llm
  - Multimodal search
  - zilliz
  - zilliz cloud
  - cloud
  - Alias
  - gov230
displayed_sidebar: goSidebar

---

# Alias

Represents a collection alias with its associated database and collection name.

```go
type Alias struct {
    DbName string
    Alias string
    CollectionName string
}
```

**PARAMETERS:**

- **DbName** (*string*)

    The name of the associated database.

- **Alias** (*string*)

    The alias name.

- **CollectionName** (*string*)

    The name of the associated collection.

## Example\{#example}

Demonstrates Alias usage.

```go
import (
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

alias, err := cli.DescribeAlias(ctx, milvusclient.NewDescribeAliasOption("bob"))
if err != nil {
	// handle error
}
fmt.Println(alias.Alias, alias.CollectionName)
```