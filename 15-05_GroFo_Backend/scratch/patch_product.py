import sys

path = sys.argv[1]
content = open(path, 'rb').read().decode('utf-8')

bonus_fields = (
    '\r\n\r\n  // -- Loyalty & Promotions -----------------------------------------\r\n'
    '  bonusPointsRate: {\r\n'
    '    type: DataTypes.FLOAT,\r\n'
    '    defaultValue: 1.0,\r\n'
    "    comment: 'Earn rate multiplier set by owner. 2.0 = double points when buying this product.',\r\n"
    '  },\r\n'
    '  isBoostedProduct: {\r\n'
    '    type: DataTypes.BOOLEAN,\r\n'
    '    defaultValue: false,\r\n'
    "    comment: 'Shown first within its category listing. Owner sets via boost plan.',\r\n"
    '  },\r\n'
)

# Insert before the closing of the fields object
marker = "  embedding: {\r\n    type: DataTypes.JSONB,\r\n    allowNull: true,\r\n  },\r\n},"
replacement = (
    "  embedding: {\r\n    type: DataTypes.JSONB,\r\n    allowNull: true,\r\n  },"
    + bonus_fields
    + "},"
)

if marker in content:
    result = content.replace(marker, replacement, 1)
    open(path, 'wb').write(result.encode('utf-8'))
    print('PATCHED OK')
else:
    print('MARKER NOT FOUND')
    # Show end of file to diagnose
    print(repr(content[-600:]))
