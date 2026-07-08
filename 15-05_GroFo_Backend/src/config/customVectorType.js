import { DataTypes } from 'sequelize';

// ── Custom pgvector type for Sequelize 6 ─────────────────────────────────────
//
// Root cause of the "ABSTRACT" error:
//   Sequelize 6 wraps all DataTypes with `classToInvokable()` at import time.
//   Extending `DataTypes.ABSTRACT` extends the *wrapper*, not the real ES6
//   class, so our `toSql()` override doesn't land on the prototype chain that
//   Sequelize calls internally.
//
// Fix:
//   Grab the underlying class via `DataTypes.ABSTRACT.prototype.constructor`
//   and extend that, then register the type on DataTypes so Sequelize's DDL
//   builder can find our `toSql()` implementation.
// ─────────────────────────────────────────────────────────────────────────────

// Get the real ABSTRACT class (unwrapped from classToInvokable)
const AbstractBase = DataTypes.ABSTRACT.prototype.constructor;

class VECTOR extends AbstractBase {
  constructor(dimensions) {
    super();
    this.dimensions = dimensions;
  }

  // Called by Sequelize DDL (ALTER TABLE / CREATE TABLE) to get the SQL type string
  toSql() {
    return `vector(${this.dimensions})`;
  }

  // Called by Sequelize before INSERT / UPDATE
  _stringify(value) {
    if (Array.isArray(value)) {
      return `[${value.join(',')}]`;
    }
    return value;
  }

  // Called after SELECT — value comes back as string "[0.1,0.2,...]"
  static parse(value) {
    if (typeof value === 'string') {
      return value
        .replace(/^\[|\]$/g, '')
        .split(',')
        .map(Number);
    }
    return value;
  }
}

// Give the type a key that Sequelize uses to resolve the type name
VECTOR.prototype.key = VECTOR.key = 'VECTOR';

// Patch Sequelize's DataTypes registry so the DDL resolver finds our class
DataTypes['VECTOR'] = VECTOR;
DataTypes['vector'] = VECTOR;

export { VECTOR };
