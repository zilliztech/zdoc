---
title: "New() | Go"
slug: /go/go/Client-New
sidebar_label: "New()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation creates a connection to the specified Milvus server with the specified configuration. | Go"
type: docx
token: TiJxdTD1yoot4TxXHHUchnERn8e
sidebar_position: 4
keywords: 
  - vector database
  - IVF
  - knn
  - Image Search
  - zilliz
  - zilliz cloud
  - cloud
  - New
  - gov230
displayed_sidebar: goSidebar

---

# New()

This operation creates a connection to the specified Milvus server with the specified configuration.

```go
func New(ctx context.Context, config *ClientConfig) (*Client, error)
```

**PARAMETERS:**

- **config** (*[ClientConfig](./Client-ClientConfig)*)

    The client configuration, including the server address, authentication, and connection options.

**RETURN TYPE:**

*\*Client, error*

**RETURNS:**

A connected Client instance ready for use. Returns an error if the connection fails.

**ERROR HANDLING:**

- **error**

    Check `err != nil` for failure details.

## Example\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

// Connect to a local Milvus server
cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	log.Fatal("failed to create client:", err)
}
defer cli.Close(ctx)

collections, err := cli.ListCollections(ctx, milvusclient.NewListCollectionOption())
if err != nil {
	log.Fatal("failed to list collections:", err)
}
fmt.Println(collections)
```
