import sys

path = sys.argv[1]
content = open(path, 'rb').read().decode('utf-8')

boost_fields = (
    '\r\n\r\n  // -- Loyalty & Promotions -----------------------------------------\r\n'
    '  boostScore: {\r\n'
    '    type: DataTypes.INTEGER,\r\n'
    '    defaultValue: 0,\r\n'
    "    comment: 'Listing rank boost. Higher = shown earlier. Set by OwnerBoostPlan service.',\r\n"
    '  },\r\n'
    '  isFeatured: {\r\n'
    '    type: DataTypes.BOOLEAN,\r\n'
    '    defaultValue: false,\r\n'
    "    comment: 'Whether a Featured/Sponsored badge is shown in listings',\r\n"
    '  },\r\n'
    '  featuredBadgeType: {\r\n'
    "    type: DataTypes.ENUM('NONE', 'FEATURED', 'TOP_PICK', 'SPONSORED'),\r\n"
    "    defaultValue: 'NONE',\r\n"
    "    comment: 'SILVER plan -> FEATURED, GOLD plan -> TOP_PICK',\r\n"
    '  },\r\n'
)

# Insert before the closing },  of the fields object (line 140 in original)
marker = "    comment: 'Minutes before effective close time to start showing \"Closing Soon\" banner',\r\n  },\r\n},"
replacement = "    comment: 'Minutes before effective close time to start showing \"Closing Soon\" banner',\r\n  }," + boost_fields + "},"

if marker in content:
    result = content.replace(marker, replacement, 1)
    open(path, 'wb').write(result.encode('utf-8'))
    print('PATCHED OK')
else:
    print('MARKER NOT FOUND')
    print(repr(content[3500:4200]))
