---
title: "GetRefreshExternalCollectionProgress() | Go"
slug: /go/go/Collection-GetRefreshExternalCollectionProgress
sidebar_label: "GetRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation returns the progress of a specified external collection refresh job. | Go"
type: docx
token: OTM3db7aroAXAYxrTy4cyVbwnGG
sidebar_position: 31
keywords: 
  - cheap vector database
  - Managed vector database
  - Pinecone vector database
  - Audio search
  - zilliz
  - zilliz cloud
  - cloud
  - GetRefreshExternalCollectionProgress()
  - gov230
displayed_sidebar: goSidebar

---

# GetRefreshExternalCollectionProgress()

This operation returns the progress of a specified external collection refresh job.

```go
func (c *Client) GetRefreshExternalCollectionProgress(ctx context.Context, option GetRefreshExternalCollectionProgressOption, callOptions ...grpc.CallOption) (*entity.RefreshExternalCollectionJobInfo, error)
```

## Request Syntax\{#request-syntax}

```go
option := client.NewGetRefreshExternalCollectionProgressOption(jobID)

result, err := client.GetRefreshExternalCollectionProgress(option)
```

**PARAMETERS:**

- **jobID** (*int64*)

    The job ID returned by `refresh_external_collection()`.

**RETURN TYPE:**

*&ast;[entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo)*

**RETURNS:**

A **RefreshExternalCollectionJobInfo** object that records the details of the specified external collection refresh job. See [RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo).

**ERROR HANDLING:**

- **error**

    Check `err != nil` for failure details.

## Example\{#example}

```go
refreshResult, err := client.RefreshExternalCollection(ctx,
    client.NewRefreshExternalCollectionOption("test_collection"))

jobID := refreshResult.JobID

for {
    progress, _ := client.GetRefreshExternalCollectionProgress(ctx,
        client.NewGetRefreshExternalCollectionProgressOption(jobID))

    fmt.Printf("State: %s\n", progress.State)

    if progress.State == entity.RefreshStateCompleted {
        fmt.Println("Refresh completed!")
        break
    }
    if progress.State == entity.RefreshStateFailed {
        fmt.Printf("Refresh failed: %s\n", progress.Reason)
        break
    }
    time.Sleep(2 * time.Second)
}
```
