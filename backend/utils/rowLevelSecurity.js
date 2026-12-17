// Row-level security for MongoDB, enforced at the model layer.
//
// Every read/update/delete on a protected collection must filter by its owner
// field, or the query is refused. Code that legitimately needs every row
// (the admin view, after requireAdmin has run) must opt in explicitly with
// .setOptions({ rlsBypass: true }), which makes that access easy to audit:
//   git grep rlsBypass

const OPS = [
  "find",
  "findOne",
  "countDocuments",
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "findOneAndDelete",
  "findOneAndReplace",
  "deleteOne",
  "deleteMany",
  "replaceOne",
];

class RowLevelSecurityError extends Error {
  constructor(model, op) {
    super(`Row-level security: ${model}.${op} must filter by owner`);
    this.name = "RowLevelSecurityError";
    this.status = 500;
  }
}

const rowLevelSecurity = (schema, { ownerField = "user" } = {}) => {
  schema.pre(OPS, function enforceOwner() {
    if (this.getOptions().rlsBypass === true) return;
    const owner = this.getFilter()?.[ownerField];
    // Must be a single concrete owner id, not an operator like { $ne: null }.
    const isConcrete = owner != null && (typeof owner !== "object" || owner._bsontype === "ObjectId");
    if (!isConcrete) throw new RowLevelSecurityError(this.model.modelName, this.op);
  });

  schema.pre("aggregate", function enforceAggregate() {
    if (this.options?.rlsBypass === true) return;
    const first = this.pipeline()[0];
    if (!first?.$match?.[ownerField]) {
      throw new RowLevelSecurityError(this._model?.modelName || "model", "aggregate");
    }
  });
};

module.exports = { rowLevelSecurity, RowLevelSecurityError };
