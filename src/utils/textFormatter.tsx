import React from 'react';
import { Text, View } from 'react-native';

export interface RenderRichTextOptions {
  hideMarkers?: boolean; // If true, completely remove markers from rendering. If false, make them invisible/size 0.1 for TextInput compatibility.
  isDark?: boolean;
  selectedFont?: string;
  defaultColor?: string;
}

export const renderRichText = (text: string, options: RenderRichTextOptions = {}) => {
  if (!text) return null;
  const { hideMarkers = true, isDark = false, selectedFont, defaultColor } = options;

  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    // Check if line is bullet list or numbered list
    const isBullet = line.startsWith('• ');
    const isNumbered = /^\d+\.\s/.test(line);
    let displayLine = line;
    let bulletPrefix = '';
    let numPrefix = '';

    if (isBullet) {
      displayLine = line.substring(2);
      bulletPrefix = '• ';
    } else if (isNumbered) {
      const match = line.match(/^(\d+\.\s)/);
      if (match) {
        numPrefix = match[1];
        displayLine = line.substring(match[1].length);
      }
    }

    const parts: React.ReactNode[] = [];
    let remaining = displayLine;
    let keyIdx = 0;

    while (remaining.length > 0) {
      const boldMatch = remaining.match(/\*\*(.*?)\*\*/);
      const italicMatch = remaining.match(/(?<!\*)\*(?!\*)(.*?)(?<!\*)\*(?!\*)/);
      const underlineMatch = remaining.match(/__(.*?)__/);

      const matches = [
        boldMatch ? { idx: boldMatch.index!, len: boldMatch[0].length, inner: boldMatch[1], marker: '**', style: { fontWeight: 'bold' as const } } : null,
        italicMatch ? { idx: italicMatch.index!, len: italicMatch[0].length, inner: italicMatch[1], marker: '*', style: { fontStyle: 'italic' as const } } : null,
        underlineMatch ? { idx: underlineMatch.index!, len: underlineMatch[0].length, inner: underlineMatch[1], marker: '__', style: { textDecorationLine: 'underline' as const } } : null,
      ].filter(Boolean).sort((a, b) => a!.idx - b!.idx);

      if (matches.length > 0) {
        const first = matches[0]!;
        if (first.idx > 0) {
          parts.push(<Text key={`plain-${keyIdx++}`}>{remaining.substring(0, first.idx)}</Text>);
        }
        
        if (hideMarkers) {
          parts.push(
            <Text key={`formatted-${keyIdx++}`} style={first.style}>
              {first.inner}
            </Text>
          );
        } else {
          parts.push(
            <Text key={`formatted-${keyIdx++}`} style={first.style}>
              <Text style={{ fontSize: 0.1, color: 'transparent', opacity: 0 }}>{first.marker}</Text>
              <Text>{first.inner}</Text>
              <Text style={{ fontSize: 0.1, color: 'transparent', opacity: 0 }}>{first.marker}</Text>
            </Text>
          );
        }
        remaining = remaining.substring(first.idx + first.len);
      } else {
        parts.push(<Text key={`plain-${keyIdx++}`}>{remaining}</Text>);
        remaining = '';
      }
    }

    // Render the line
    return (
      <View key={lineIdx} style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 2 }}>
        {isBullet && (
          <Text style={{ color: isDark ? '#FB923C' : '#EA580C', marginRight: 6, fontSize: 15, fontFamily: selectedFont }}>
            •
          </Text>
        )}
        {isNumbered && (
          <Text style={{ color: isDark ? '#FB923C' : '#EA580C', marginRight: 6, fontSize: 15, fontFamily: selectedFont }}>
            {numPrefix.trim()}
          </Text>
        )}
        <Text
          style={{
            color: defaultColor || (isDark ? '#CBD5E1' : '#334155'),
            fontSize: 15,
            lineHeight: 22,
            fontFamily: selectedFont,
            flex: 1,
          }}
        >
          {parts}
        </Text>
      </View>
    );
  });
};
