export function createMockModel(schema, records = []) {
  const calls = { find: 0, findById: 0, distinct: 0, countDocuments: 0 };
  const model = {
    schema,
    records,
    calls,
    failQueries: false,

    find(filter = {}) {
      model.assertAvailable();
      calls.find += 1;
      const selected = model.records.filter((record) =>
        Object.entries(filter).every(([key, value]) => record[key] === value),
      );
      return new MockQuery(selected);
    },

    findById(id) {
      model.assertAvailable();
      calls.findById += 1;
      return new MockQuery(
        model.records.filter((record) => record._id === id),
        true,
      );
    },

    distinct(field) {
      model.assertAvailable();
      calls.distinct += 1;
      return Promise.resolve([
        ...new Set(model.records.map((record) => record[field])),
      ]);
    },

    countDocuments(filter = {}) {
      model.assertAvailable();
      calls.countDocuments += 1;
      return Promise.resolve(
        model.records.filter((record) =>
          Object.entries(filter).every(([key, value]) => record[key] === value),
        ).length,
      );
    },

    assertAvailable() {
      if (model.failQueries) {
        throw new Error("mock database failure");
      }
    },
  };

  class MockQuery {
    constructor(results, single = false) {
      this.results = [...results];
      this.single = single;
      this.projection = [];
      this.offset = 0;
      this.maximum = Infinity;
    }

    select(fields) {
      this.projection = fields.split(" ");
      return this;
    }

    sort(order) {
      this.results.sort((left, right) => {
        for (const [field, direction] of Object.entries(order)) {
          const leftValue = left[field];
          const rightValue = right[field];
          if (leftValue === rightValue) continue;

          let comparison;
          if (leftValue instanceof Date && rightValue instanceof Date) {
            comparison = leftValue.getTime() - rightValue.getTime();
          } else if (
            typeof leftValue === "number" &&
            typeof rightValue === "number"
          ) {
            comparison = leftValue - rightValue;
          } else {
            comparison = String(leftValue).localeCompare(String(rightValue));
          }
          return comparison * direction;
        }
        return 0;
      });
      return this;
    }

    skip(offset) {
      this.offset = offset;
      return this;
    }

    limit(maximum) {
      this.maximum = maximum;
      return this;
    }

    lean() {
      return this;
    }

    then(resolve, reject) {
      const selected = this.results
        .slice(this.offset, this.offset + this.maximum)
        .map((record) =>
          Object.fromEntries(
            Object.entries(record).filter(
              ([key]) => key === "_id" || this.projection.includes(key),
            ),
          ),
        );
      return Promise.resolve(this.single ? selected[0] ?? null : selected).then(
        resolve,
        reject,
      );
    }
  }

  return model;
}
