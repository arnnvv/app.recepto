import React from "react";
import { PlayWidget } from "@app/types/model/plays";
import { FilterField } from "@/types/persona-filters";
import DynamicWidget from "@app/components/DynamicWidget";

interface EditableWidgetProps {
  widget: PlayWidget;
  value: any; // Can be direct value or object with key-value pairs
  onChange: (key: string, value: any) => void;
}

const EditableWidget: React.FC<EditableWidgetProps> = ({ widget, value, onChange }) => {
  // Transform PlayWidget to FilterField format for DynamicWidget
  const field: FilterField = {
    id: widget.key,
    widget_type: widget.widget_type as any,
    title: widget.title,
    description: widget.description,
    widget_parameters: widget.widget_parameters,
    parameters_type: widget.parameters.map((p) => ({
      key: p.key,
      type: p.type as any,
      hint: p.hint,
      options: p.options,
      is_required: p.is_required,
    })),
    group: "basic_info", // Default group; (not needed for play widgets)
  };

  // DynamicWidget expects { [fieldId]: value }
  // For single-parameter widgets: value is already the direct value
  // For multi-parameter widgets: value is an object with key-value pairs
  return (
    <DynamicWidget
      field={field}
      value={{ [widget.key]: value }}
      onChange={(key, newValue) => onChange(key, newValue)}
    />
  );
};

export default EditableWidget;
