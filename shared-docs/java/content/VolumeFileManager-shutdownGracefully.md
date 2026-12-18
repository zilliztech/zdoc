# shutdownGracefully()

This operation closes the current Volume storage session and releases its resources.

```java
public void shutdownGracefully()
```

Wait for any asynchronous uploads to complete before releasing the session.

## Example

```java
volumeFileManager.shutdownGracefully();
```
