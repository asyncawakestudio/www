import { Box, Link, List, ListItem, ListItemText, Typography } from "@mui/material";

/* The three services are defined once so the list and tests stay in sync. */
const SERVICES = [
  { title: "Build", detail: "new software, production-ready (SPARC) from day one" },
  { title: "Maintain", detail: "keep existing software secure, updated and healthy" },
  {
    title: "Fix",
    detail: "harden and rescue everything else, AI-generated apps included",
  },
];

export default function Home() {
  return (
    <Box sx={{ textAlign: "left", py: { xs: 6, md: 10 } }}>
      <Typography data-testid="home-title">
        Async Awake Studio creates secure, performant, accessible, responsive
        and compliant (SPARC) applications.
      </Typography>

      <Typography data-testid="home-services-intro" sx={{ mt: 4 }}>
        Whatever state your software is in, we help:
      </Typography>
      <List
        data-testid="home-services"
        sx={{ listStyleType: "disc", pl: 4, py: 1 }}
      >
        {SERVICES.map((service) => (
          <ListItem
            key={service.title}
            disableGutters
            sx={{ display: "list-item", py: 0.25 }}
          >
            <ListItemText
              primary={
                <span>
                  <strong>{service.title}</strong> — {service.detail}
                </span>
              }
            />
          </ListItem>
        ))}
      </List>

      <Typography data-testid="home-cta" sx={{ mt: 4 }}>
        Get in touch at{" "}
        <Link href="mailto:contact@asyncawake.studio">
          contact@asyncawake.studio
        </Link>
        .
      </Typography>
    </Box>
  );
}
