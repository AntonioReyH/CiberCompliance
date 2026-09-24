import * as React from 'react';

import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import HelpIcon from '@mui/icons-material/Help';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SecurityIcon from '@mui/icons-material/Security';

import { useLocation } from 'react-router-dom';

const lightColor = 'rgba(255, 255, 255, 0.7)';

interface HeaderProps {
  onDrawerToggle: () => void;
}

export default function Header({ onDrawerToggle }: HeaderProps) {
  const location = useLocation();

  // =========================================================
  // TÍTULO PRINCIPAL
  // =========================================================

  const getHeaderTitle = () => {
    switch (location.pathname) {
      case '/dashboard':
        return 'Dashboard Principal';

      case '/leyes':
        return 'Leyes y Decretos';

      case '/controles':
        return 'Matriz de Controles (DOC)';

      case '/evaluacion':
        return 'Autoevaluación de Cumplimiento';

      case '/incidentes':
        return 'Gestión de Incidentes ANCI';

      case '/arco':
        return 'Solicitudes Derechos ARCO';

      case '/usuarios':
        return 'Administración de Usuarios';

      case '/auditorias':
        return 'Registro de Auditorías';

      default:
        return 'CiberCompliance';
    }
  };

  // =========================================================
  // TABS
  // =========================================================

  const renderTabs = () => {
    switch (location.pathname) {
      case '/incidentes':
        return (
          <Tabs value={0} textColor="inherit">
            <Tab label="Monitor de Eventos" />
            <Tab label="Historial de Reportes" />
            <Tab label="En Mitigación" />
            <Tab label="Cerrados" />
          </Tabs>
        );

      case '/leyes':
        return (
          <Tabs value={0} textColor="inherit">
            <Tab label="Leyes Marco" />
            <Tab label="Decretos Supremos" />
            <Tab label="Resoluciones Exentas" />
          </Tabs>
        );

      case '/evaluacion':
        return (
          <Tabs value={0} textColor="inherit">
            <Tab label="Pendientes" />
            <Tab label="Completadas" />
            <Tab label="Histórico Anual" />
          </Tabs>
        );

      case '/arco':
        return (
          <Tabs value={0} textColor="inherit">
            <Tab label="Nuevas Solicitudes" />
            <Tab label="En Plazo Legal" />
            <Tab label="Vencidas" />
          </Tabs>
        );

      default:
        return null;
    }
  };

  // =========================================================
  // BOTONES DE ACCIÓN
  // =========================================================

  const renderActionButtons = () => {
    if (location.pathname === '/incidentes') {
      return (
        <Button
          sx={{
            borderColor: lightColor,
          }}
          variant="outlined"
          color="inherit"
          size="small"
        >
          Generar Reporte a ANCI
        </Button>
      );
    }

    if (location.pathname === '/evaluacion') {
      return (
        <Button
          sx={{
            borderColor: lightColor,
          }}
          variant="outlined"
          color="inherit"
          size="small"
        >
          Exportar PDF CMF
        </Button>
      );
    }

    return null;
  };

  const tabs = renderTabs();

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,

        m: 0,
        p: 0,

        flexShrink: 0,
        backgroundColor: 'red',
      }}
    >
      {/* =====================================================
          PRIMERA BARRA
      ====================================================== */}

      <AppBar
        color="primary"
        position="static"
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,

          m: 0,
          p: 0,

          flexShrink: 0,

          boxSizing: 'border-box',
        }}
      >
        <Toolbar
          sx={{
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,

            boxSizing: 'border-box',

            px: {
              xs: 1,
              sm: 2,
            },
          }}
        >
          <Grid
            container
            spacing={1}
            sx={{
              width: '100%',
              minWidth: 0,
              alignItems: 'center',
            }}
          >
            {/* MENÚ MOBILE */}
            <Grid
              sx={{
                display: {
                  xs: 'block',
                  sm: 'none',
                },
              }}
            >
              <IconButton
                color="inherit"
                aria-label="open drawer"
                onClick={onDrawerToggle}
                edge="start"
              >
                <MenuIcon />
              </IconButton>
            </Grid>

            {/* LOGO */}
            <Grid>
              <Typography
                variant="body1"
                sx={{
                  color: 'white',
                  fontWeight: 'bold',
                  mr: 2,

                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,

                  whiteSpace: 'nowrap',
                }}
              >
                <SecurityIcon fontSize="small" />

                CiberCompliance
              </Typography>
            </Grid>

            {/* NOTIFICACIONES */}
            <Grid>
              <Tooltip title="Alertas del Sistema">
                <IconButton color="inherit">
                  <NotificationsIcon />
                </IconButton>
              </Tooltip>
            </Grid>

            {/* ESPACIO FLEXIBLE */}
            <Grid
              size="grow"
              sx={{
                minWidth: 0,
              }}
            />

            {/* USUARIO */}
            <Grid>
              <Typography
                variant="body2"
                sx={{
                  color: lightColor,
                  mr: 2,
                  whiteSpace: 'nowrap',
                }}
              >
                Admin_Sistema
              </Typography>
            </Grid>

            {/* AVATAR */}
            <Grid>
              <IconButton
                color="inherit"
                sx={{
                  p: 0.5,
                }}
              >
                <Avatar
                  src="/static/images/avatar/1.jpg"
                  alt="Usuario"
                />
              </IconButton>
            </Grid>
          </Grid>
        </Toolbar>
      </AppBar>

      {/* =====================================================
          SEGUNDA BARRA
      ====================================================== */}

      <AppBar
        component="div"
        color="primary"
        position="static"
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,

          m: 0,
          p: 0,

          boxSizing: 'border-box',

          zIndex: 0,
        }}
      >
        <Toolbar
          sx={{
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,

            boxSizing: 'border-box',

            px: {
              xs: 2,
              sm: 3,
            },
          }}
        >
          <Grid
            container
            spacing={1}
            sx={{
              width: '100%',
              minWidth: 0,
              alignItems: 'center',
            }}
          >
            {/* TÍTULO */}
            <Grid
              size="grow"
              sx={{
                minWidth: 0,
              }}
            >
              <Typography
                variant="h5"
                component="h1"
                sx={{
                  color: 'inherit',

                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {getHeaderTitle()}
              </Typography>
            </Grid>

            {/* BOTÓN */}
            <Grid>
              {renderActionButtons()}
            </Grid>

            {/* AYUDA */}
            <Grid>
              <Tooltip title="Ayuda sobre este módulo">
                <IconButton color="inherit">
                  <HelpIcon />
                </IconButton>
              </Tooltip>
            </Grid>
          </Grid>
        </Toolbar>
      </AppBar>

      {/* =====================================================
          TERCERA BARRA - TABS
      ====================================================== */}

      {tabs && (
        <AppBar
          component="div"
          position="static"
          elevation={0}
          sx={{
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,

            m: 0,
            p: 0,

            boxSizing: 'border-box',

            zIndex: 0,
          }}
        >
          {tabs}
        </AppBar>
      )}
    </Box>
  );
}
