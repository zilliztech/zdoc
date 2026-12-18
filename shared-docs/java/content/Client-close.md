# close()

Closes the client, cancels pending retries, and releases the gRPC channel.

```java
public void close()
public void close(long maxWaitSeconds) throws InterruptedException
```

The no-argument overload waits up to 60 seconds for channel termination. It logs an interruption internally. Use the second overload to specify the timeout in seconds and handle an interruption yourself.

## Example

Close the client when you finish using it.

```java
client.close();
```
