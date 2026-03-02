"use client";

import { useEffect, useRef } from "react";
import { Box, IconButton, Stack, Tooltip } from "@mui/material";
import {
  FormatBold,
  FormatItalic,
  FormatListBulleted,
  FormatListNumbered,
  FormatQuote,
  Title,
  Link as LinkIcon,
} from "@mui/icons-material";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

function runCommand(command: string, value?: string) {
  document.execCommand(command, false, value);
}

export default function RichTextEditor({ value, onChange }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editorRef.current) return;
    if (editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || "";
    }
  }, [value]);

  const handleInput = () => {
    onChange(editorRef.current?.innerHTML ?? "");
  };

  const handleLink = () => {
    const url = window.prompt("Enter URL");
    if (!url) return;
    runCommand("createLink", url);
    handleInput();
  };

  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
      <Stack direction="row" spacing={1} sx={{ p: 1, borderBottom: 1, borderColor: "divider" }}>
        <Tooltip title="Heading 2">
          <IconButton size="small" onClick={() => runCommand("formatBlock", "h2")}>
            <Title fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Heading 3">
          <IconButton size="small" onClick={() => runCommand("formatBlock", "h3")}>
            <Title fontSize="small" sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Bold">
          <IconButton size="small" onClick={() => runCommand("bold")}>
            <FormatBold fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Italic">
          <IconButton size="small" onClick={() => runCommand("italic")}>
            <FormatItalic fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Bulleted list">
          <IconButton size="small" onClick={() => runCommand("insertUnorderedList")}>
            <FormatListBulleted fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Numbered list">
          <IconButton size="small" onClick={() => runCommand("insertOrderedList")}>
            <FormatListNumbered fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Blockquote">
          <IconButton size="small" onClick={() => runCommand("formatBlock", "blockquote")}>
            <FormatQuote fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Insert link">
          <IconButton size="small" onClick={handleLink}>
            <LinkIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
      <Box
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onBlur={handleInput}
        sx={{
          p: 2,
          minHeight: 180,
          outline: "none",
          fontSize: 16,
          lineHeight: 1.6,
        }}
      />
    </Box>
  );
}
