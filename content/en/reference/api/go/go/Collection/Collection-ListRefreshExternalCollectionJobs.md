---
title: "ListRefreshExternalCollectionJobs() | Go"
slug: /go/go/Collection-ListRefreshExternalCollectionJobs
sidebar_label: "ListRefreshExternalCollectionJobs()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation lists the external collection refresh jobs of all or specified collections. | Go"
type: docx
token: KTeqdqUI2o3YO1xg3EXcJqGcnbe
sidebar_position: 32
keywords: 
  - how do vector databases work
  - vector db comparison
  - openai vector db
  - natural language processing database
  - zilliz
  - zilliz cloud
  - cloud
  - ListRefreshExternalCollectionJobs()
  - gov230
displayed_sidebar: goSidebar

---

# ListRefreshExternalCollectionJobs()

This operation lists the external collection refresh jobs of all or specified collections.

```go
func (c *Client) ListRefreshExternalCollectionJobs(ctx context.Context, option ListRefreshExternalCollectionJobsOption, callOptions ...grpc.CallOption) ([]*entity.RefreshExternalCollectionJobInfo, error)
```

## Request Syntax\{#request-syntax}

```go
option := client.NewListRefreshExternalCollectionJobsOption(collectionName)

result, err := client.ListRefreshExternalCollectionJobs(option)
```

**PARAMETERS:**

- **collectionName** (*string*)

    The name of the target collection. If this parameter is left unspecified, the refresh jobs of all external collections are turned.

**RETURN TYPE:**

*[]*[entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo), error*

**RETURNS:**

A list of [entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo) struct, each recording the details of an external collection refresh job.

**ERROR HANDLING:**

- **error**

    Check `err != nil` for failure details.

## Example\{#example}

```go
// List refresh jobs of a specified collection
option := client.NewListRefreshExternalCollectionJobsOption("test_collection")

result, err = client.ListRefreshExternalCollectionJobs(option)
```
