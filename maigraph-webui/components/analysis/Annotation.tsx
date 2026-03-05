import React from "react";

interface AnnotationProps {
  children: React.ReactNode;
}

export default function Annotation({ children }: AnnotationProps) {
  return <span className="bg-red-300">{children}</span>;
};

export function injectAnnotationsWithComponent(
  originalString: string,
  annotations: [number, number][],
  AnnotationComponent: React.FC<AnnotationProps>
): React.ReactNode {
  // Sort annotations by startIndex to ensure proper order
  const sortedAnnotations = annotations.sort((a, b) => a[0] - b[0]);

  const result: React.ReactNode[] = [];
  let currentIndex = 0;

  sortedAnnotations.forEach(([startIndex, endIndex], index) => {
    // Add unhighlighted text before the annotation
    if (currentIndex < startIndex) {
      result.push(originalString.slice(currentIndex, startIndex));
    }

    // Add the highlighted annotation using the custom component
    const highlightedText = originalString.slice(startIndex, endIndex + 1);
    result.push(
      <AnnotationComponent key={`highlight-${index}`}>
        {highlightedText}
      </AnnotationComponent>
    );

    // Update the current index
    currentIndex = endIndex + 1;
  });

  // Add any remaining unhighlighted text after the last annotation
  if (currentIndex < originalString.length) {
    result.push(originalString.slice(currentIndex));
  }

  return result;
}