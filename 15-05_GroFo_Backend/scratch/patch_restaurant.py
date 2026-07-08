import sys

path = sys.argv[1]
content = open(path, 'rb').read().decode('utf-8')

boost_fields = (
    '\n\n  // -- Loyalty & Promotions -----------------------------------------\n'
    '  boostScore: {\n'
    '    type: DataTypes.INTEGER,\n'
    '    defaultValue: 0,\n'
    "    comment: 'Listing rank boost. Higher = shown earlier. Set by OwnerBoostPlan service.',\n"
    '  },\n'
    '  featuredBadgeType: {\n'
    "    type: DataTypes.ENUM('NONE', 'FEATURED', 'TOP_PICK', 'SPONSORED'),\n"
    "    defaultValue: 'NONE',\n"
    "    comment: 'SILVER plan -> FEATURED, GOLD plan -> TOP_PICK',\n"
    '  },\n'
)

marker = "  supportsOnlinePayment: {\n    type: DataTypes.BOOLEAN,\n    defaultValue: true,\n  },\n}, {"
replacement = (
    "  supportsOnlinePayment: {\n    type: DataTypes.BOOLEAN,\n    defaultValue: true,\n  },"
    + boost_fields
    + "}, {"
)

if marker in content:
    result = content.replace(marker, replacement, 1)
    open(path, 'wb').write(result.encode('utf-8'))
    print('PATCHED OK')
else:
    print('MARKER NOT FOUND')
    print(repr(content[-400:]))
