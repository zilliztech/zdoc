# close()

This operation closes the client and releases the underlying gRPC channel, cancelling pending async retries and waiting up to one minute for in-flight calls to finish.

```java
public void close()
```

**EXCEPTIONS:**

- **MilvusException**

    Raised when the server rejects the request or the RPC fails. Inspect the server error message for the exact failure reason.

## Example

Close the client after all operations are complete.

```java
client.close();
```
