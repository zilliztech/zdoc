# shutdownGracefully()

This operation closes the current Volume storage session and releases its resources.

```java
public void shutdownGracefully()
```

**EXCEPTIONS:**

- **Exception**

    Raised when request validation, transport, or server execution fails. Inspect the exception message for the exact failure reason.

## Example

```java
manager.shutdownGracefully();
```
