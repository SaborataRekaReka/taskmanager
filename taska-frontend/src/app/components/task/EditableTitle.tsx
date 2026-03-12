import React, { useRef, useState, useEffect } from 'react';

interface EditableTitleProps {
  title: string;
  onUpdate: (newTitle: string) => void;
  className?: string; // Add optional className property
}

const EditableTitle: React.FC<EditableTitleProps> = ({ title, onUpdate, className = "" }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(title);
  const editableRef = useRef<HTMLSpanElement>(null);
  const hasSetFocus = useRef<boolean>(false);

  // Обновляем локальное состояние при изменении props
  useEffect(() => {
    setEditedTitle(title);
  }, [title]);

  useEffect(() => {
    if (isEditing && editableRef.current && !hasSetFocus.current) {
      editableRef.current.innerText = editedTitle;
      editableRef.current.focus();
      const range = document.createRange();
      range.selectNodeContents(editableRef.current);
      range.collapse(false);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      hasSetFocus.current = true;
    }
  }, [isEditing, editedTitle]);

  const handleBlur = () => {
    const newText = editableRef.current?.innerText || "";

    // Вызываем onUpdate только если текст действительно изменился
    if (newText !== title) {
      onUpdate(newText);
    }

    setEditedTitle(newText);
    setIsEditing(false);
    hasSetFocus.current = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      editableRef.current?.blur();
    }
  };

  if (isEditing) {
    return (
      <span
        ref={editableRef}
        contentEditable
        suppressContentEditableWarning
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={className}
        style={{
          cursor: "text",
          outline: "none",
          border: "none",
          background: "transparent",
          padding: 0,
          margin: 0,
        }}
      />
    );
  }

  return (
    <span
      style={{ cursor: "text" }}
      onClick={() => {
        setEditedTitle(title);
        setIsEditing(true);
      }}
      className={className}
    >
      {title}
    </span>
  );
};

export default EditableTitle;
