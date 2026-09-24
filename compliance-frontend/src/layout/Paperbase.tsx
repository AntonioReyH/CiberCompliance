import * as React from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';

import Navigator from './Navigator';
import Header from './Header';

import { Outlet } from 'react-router-dom';

const drawerWidth = 256;

let theme = createTheme({
  palette: {
    primary: {
      light: '#63ccff',
      main: '#009be5',
      dark: '#006db3',
    },
  },

  typography: {
    h5: {
      fontWeight: 500,
      fontSize: 26,
      letterSpacing: 0.5,
    },
  },

  shape: {
    borderRadius: 0,
  },

  mixins: {
    toolbar: {
      minHeight: 48,
    },
  },
});

theme = {
  ...theme,

  components: {
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#081627',
          width: drawerWidth,
          boxSizing: 'border-box',
        },
      },
    },

    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },

        contained: {
          boxShadow: 'none',

          '&:active': {
            boxShadow: 'none',
          },
        },
      },
    },

    MuiTabs: {
      styleOverrides: {
        root: {
          marginLeft: theme.spacing(1),
        },

        indicator: {
          height: 3,
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
          backgroundColor: theme.palette.common.white,
        },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          margin: '0 16px',
          minWidth: 0,
          padding: 0,

          [theme.breakpoints.up('md')]: {
            padding: 0,
            minWidth: 0,
          },
        },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          padding: theme.spacing(1),
        },
      },
    },

    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 0,
        },
      },
    },

    MuiDivider: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgb(255,255,255,0.15)',
        },
      },
    },

    MuiListItemButton: {
      styleOverrides: {
        root: {
          '&.Mui-selected': {
            color: '#4fc3f7',
          },
        },
      },
    },

    MuiListItemText: {
      styleOverrides: {
        primary: {
          fontSize: 14,
          fontWeight: theme.typography.fontWeightMedium,
        },
      },
    },

    MuiListItemIcon: {
      styleOverrides: {
        root: {
          color: 'inherit',
          minWidth: 'auto',
          marginRight: theme.spacing(2),

          '& svg': {
            fontSize: 20,
          },
        },
      },
    },

    MuiAvatar: {
      styleOverrides: {
        root: {
          width: 32,
          height: 32,
          borderRadius: 0,
        },
      },
    },
  },
};

export default function Paperbase() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const isSmUp = useMediaQuery(theme.breakpoints.up('sm'));

  const handleDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  return (
  <ThemeProvider theme={theme}>
    <CssBaseline />

    <Box
      sx={{
        display: 'flex',
        width: '100%',
        height: '100vh',
        overflow: 'hidden',
      }}
    >
      {/* SIDEBAR */}
      <Box
        component="nav"
        sx={{
          width: { sm: drawerWidth },
          flexShrink: 0,
          height: '100vh',
        }}
      >
        {!isSmUp && (
          <Navigator
            variant="temporary"
            open={mobileOpen}
            onClose={handleDrawerToggle}
            sx={{
              '& .MuiDrawer-paper': {
                width: drawerWidth,
                boxSizing: 'border-box',
              },
            }}
          />
        )}

        <Navigator
          variant="permanent"
          sx={{
            display: {
              xs: 'none',
              sm: 'block',
            },

            '& .MuiDrawer-paper': {
              width: drawerWidth,
              boxSizing: 'border-box',
            },
          }}
        />
      </Box>

      {/* ÁREA PRINCIPAL */}
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          height: '100vh',

          display: 'flex',
          flexDirection: 'column',

          overflow: 'hidden',
        }}
      >
        {/* HEADER */}
        <Header onDrawerToggle={handleDrawerToggle} />

        {/* CONTENIDO */}
        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,

            width: '100%',

            overflowX: 'hidden',
            overflowY: 'auto',

            bgcolor: '#fbfbfb',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  </ThemeProvider>
);
}
