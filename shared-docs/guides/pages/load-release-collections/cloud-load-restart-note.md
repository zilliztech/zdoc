<div class="alert note">

After a cluster restart, collections that were previously loaded are reloaded automatically — you do not need to load them again. Collections that were released before the restart remain released until you explicitly load them.

Searches and queries may be temporarily unavailable while a collection reloads. Use `get_load_state()` to confirm that the collection is `Loaded` before resuming searches and queries.

</div>
