---
title: "session() | Go"
slug: /go/go/Client-session
sidebar_label: "session()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation creates a lightweight DQL session bound to a target cluster ID in a global-cluster deployment. | Go"
type: docx
token: shared-Client-session
sidebar_position: 6
keywords: 
  - session()
  - Zilliz Cloud
  - zilliz cloud
  - cloud
  - global cluster
  - cluster routing
  - gov230
displayed_sidebar: goSidebar

---

# session()

Creates a lightweight DQL session bound to a target cluster ID in a global-cluster deployment.

> **Note:** This operation applies to Zilliz Cloud only.

```go
func (c *Client) Session(clusterID string) *Session
```

Every DQL request issued through the session carries the cluster ID in the request params (`search_params`, `query_params`, or `rank_params`) so a global-cluster gateway can route it to the target cluster. For `SearchIterator`, the session pins the cluster ID on a cloned iterator option, so iterator pagination does not alter the caller's search parameters. A session never owns the underlying connection: it delegates every call to the parent client and follows the parent's reconnect behavior.

**PARAMETERS:**

- **clusterID** (*string*)

    **[REQUIRED]**

    The ID of the target cluster that should serve DQL requests.

**RETURNS:**

*Session*

A DQL-only view of the parent client with the following methods:

- `Search(ctx, option SearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)`
- `HybridSearch(ctx, option HybridSearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)`
- `Query(ctx, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)`
- `Get(ctx, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)`
- `QueryIterator(ctx, option QueryIteratorOption, callOptions ...grpc.CallOption) (QueryIterator, error)`
- `SearchIterator(ctx, option SearchIteratorOption, callOptions ...grpc.CallOption) (SearchIterator, error)`

**CONSTANTS AND ERRORS:**

- `ClusterIDKey` (*string*): the request param key (`"cluster_id"`) injected into DQL requests.
- `ErrSessionClosed`: returned when a DQL operation is called on a session after `Close()`.

**SESSION CLOSE:**

- `Close()`

    Marks the session closed so new DQL calls return `ErrSessionClosed`. It does not cancel in-flight RPCs, wait for them, or close the parent client. Closing the parent makes the session unusable as well.

## Example\{#example}

```go
package main

import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

func main() {
	ctx := context.Background()
	cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
		Address: "https://your-cluster-endpoint",
		APIKey:  "YOUR_API_KEY",
	})
	if err != nil {
		log.Fatal(err)
	}
	defer cli.Close(ctx)

	session := cli.Session("your-cluster-id")
	defer session.Close()

	option := milvusclient.NewQueryOption("my_collection").WithLimit(10)
	result, err := session.Query(ctx, option)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("rows: %d", result.Len())
}
```
