---
title: "UpdatePassword() | Go"
slug: /go/go/Authentication-UpdatePassword
sidebar_label: "UpdatePassword()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation updates the password for an existing user. | Go"
type: docx
token: W0UgdXTMmoA1VVx5Cooc1Re8nnb
sidebar_position: 25
keywords: 
  - Context Window
  - Natural language search
  - Similarity Search
  - multimodal RAG
  - zilliz
  - zilliz cloud
  - cloud
  - UpdatePassword
  - gov230
displayed_sidebar: goSidebar

---

# UpdatePassword()

This operation updates the password for an existing user.

```go
func (c *Client) UpdatePassword(ctx context.Context, opt UpdatePasswordOption, callOpts ...grpc.CallOption) error
```

## Request Syntax\{#request-syntax}

```go
option := milvusclient.NewUpdatePasswordOption(userName, oldPassword, newPassword)

err := client.UpdatePassword(ctx, option)
```

**PARAMETERS:**

- **userName** (*string*)

    The name of the user.

- **oldPassword** (*string*)

    The current password for verification.

- **newPassword** (*string*)

    The new password to set.

**BUILDER METHODS:**

- `NewUpdatePasswordOption(userName string, oldPassword string, newPassword string)`

    Creates an update-password option for the specified user name, old password, and new password.

- `WithDescription(description string)`

    Sets a description for the password update.

**RETURN TYPE:**

*error*

**RETURNS:**

Returns nil on success, or an error describing what went wrong.

**ERROR HANDLING:**

- **error**

    Check `err != nil` for failure details.

## Example\{#example}

```go
import (
	"context"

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

err = cli.UpdatePassword(ctx, milvusclient.NewUpdatePasswordOption("my_user", "P@ssw0rd", "NewP@ssw0rd"))
if err != nil {
	// handle error
}
```
