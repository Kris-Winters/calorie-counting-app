import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

export function KeyboardAvoidingScreen({ raised, children }: { raised?: boolean; children: ReactNode }) {
  const frame = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);
  return (
    <View
      ref={frame}
      style={{ flex: 1, zIndex: raised ? 1 : 0 }}
      onLayout={() => frame.current?.measure((_x, _y, _width, _height, _pageX, pageY) => setTop(pageY))}>
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top} style={{ flex: 1 }}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}
