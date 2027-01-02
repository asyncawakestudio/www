import {
  Backdrop,
  Box,
  IconButton,
  Link,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ModeEdit as EditModeIcon,
  Preview as PreviewModeIcon,
  SaveAlt as SaveIcon,
  QrCodeScanner,
} from "@mui/icons-material";
import React from "react";
import Markdown from "react-markdown";
import { useNavigate, useParams } from "react-router";
import { QRCodeSVG as QR } from "qrcode.react";
import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";

import style from "./Zettel.module.css";

type AppSchema = {
  content: string;
};

/* Serialize state to a compressed, URL-safe string; lz-string output needs no base64 step. */
export function serialize(data: AppSchema): string {
  return compressToEncodedURIComponent(JSON.stringify(data));
}

/* Restore content from a URL hash; empty on missing/invalid. */
export function deserialize(hash: string | undefined): string {
  if (!hash) return "";
  try {
    const json = decompressFromEncodedURIComponent(hash);
    if (json) return (JSON.parse(json) as AppSchema).content;
  } catch {
    /* Not a compressed hash — fall through to the legacy base64 format. */
  }
  try {
    /* Links created before compression stored raw base64 JSON. */
    return (JSON.parse(window.atob(hash)) as AppSchema).content;
  } catch {
    return "";
  }
}

export default function Zettel() {
  const { hash } = useParams();
  const navigate = useNavigate();

  const [content, setContent] = React.useState<string>(() =>
    deserialize(hash),
  );
  const [isQRVisible, setIsQRVisible] = React.useState<boolean>(false);
  const [mode, setMode] = React.useState<"Edit" | "Preview">("Preview");

  const handleContentChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setContent(event.target.value);
  };

  const handleSaveAction = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey && event.key === "s") {
      event.preventDefault();
      const encoded = save({ content });
      navigate(`/service/zk/${encoded}`);
    }
  };

  const handleModeChange = () => {
    setMode(mode === "Edit" ? "Preview" : "Edit");
  };

  const handleQRVisibleChange = () => {
    setIsQRVisible(!isQRVisible);
  };

  function save(data: AppSchema): string {
    return serialize(data);
  }

  return (
    <Box className={style.Box} sx={{ maxWidth: 960, mx: "auto", px: 3, py: 4 }}>
      <Box className={style.Header}>
        <Tooltip
          sx={{ position: "absolute", left: 10 }}
          title="Just another zettelkasten — back to Async Awake Studio"
        >
          <Link className={style.Title} href="#/" underline="none">
            [zk]
          </Link>
        </Tooltip>
        <Tooltip title="Generate QR Code">
          <IconButton
            className={style.Button}
            data-testid="qr"
            onClick={handleQRVisibleChange}
          >
            <QrCodeScanner fontSize="large" />
          </IconButton>
        </Tooltip>
        <Tooltip title={mode === "Edit" ? "Preview" : "Edit"}>
          <IconButton
            className={style.Button}
            data-testid="mode"
            onClick={handleModeChange}
          >
            {mode === "Edit" ? (
              <PreviewModeIcon fontSize="large" />
            ) : (
              <EditModeIcon fontSize="large" />
            )}
          </IconButton>
        </Tooltip>
        <Tooltip title="Save">
          <IconButton
            className={style.Button}
            data-testid="save"
            onClick={() => {
              const encoded = save({ content });
              navigate(`/service/zk/${encoded}`);
            }}
          >
            <SaveIcon fontSize="large" />
          </IconButton>
        </Tooltip>
      </Box>
      {mode === "Edit" ? (
        <TextField
          multiline
          data-testid="content"
          onChange={handleContentChange}
          onKeyDown={handleSaveAction}
          sx={{
            "& .MuiOutlinedInput-root": {
              "& fieldset": {
                border: "0px",
                padding: "0px",
              },
            },
          }}
          placeholder="Start your knowledge base from your browser.. Press the Edit icon (or middle icon on top right) type something, press Ctrl+S (right icon on top right if on mobile), copy URL and share to someone."
          value={content}
        />
      ) : (
        <Markdown>
          {content === ""
            ? "Start your knowledge base from your browser.. Press the Edit icon (or middle icon on top right) type something, press Ctrl+S (right icon on top right if on mobile), copy URL and share to someone."
            : content}
        </Markdown>
      )}
      <Backdrop
        sx={(theme) => ({ color: "#fff", zIndex: theme.zIndex.drawer + 1 })}
        className={style.Overlay}
        data-testid="overlay"
        open={isQRVisible}
        onClick={handleQRVisibleChange}
      >
        <Box className={style.QRCard}>
          <QR
            bgColor="#FFFFFF"
            fgColor="#111111"
            marginSize={2}
            value={window.location.href}
          />
          <Typography sx={{ color: "text.secondary" }} variant="body2">
            Scan now to share!
          </Typography>
        </Box>
      </Backdrop>
    </Box>
  );
}
