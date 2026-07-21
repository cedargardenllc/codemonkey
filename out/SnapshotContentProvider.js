"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SnapshotContentProvider = exports.SNAPSHOT_SCHEME = void 0;
exports.SNAPSHOT_SCHEME = "codemonkey-snapshot";
class SnapshotContentProvider {
    snapshots = new Map();
    provideTextDocumentContent(uri) {
        return this.snapshots.get(uri.toString()) ?? "";
    }
    store(uri, content) {
        this.snapshots.set(uri.toString(), content);
    }
}
exports.SnapshotContentProvider = SnapshotContentProvider;
//# sourceMappingURL=SnapshotContentProvider.js.map