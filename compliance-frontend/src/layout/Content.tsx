import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import Box from '@mui/material/Box'; 
export default function Content() {
  return (
    <Paper sx={{ width: '100%', margin: 'auto', overflow: 'hidden' }}>
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{ borderBottom: '1px solid rgba(0, 0, 0, 0.12)' }}
      >
        <Toolbar>
          <Grid container spacing={2} sx={{ alignItems: 'center' }}>
            <Grid>
              <SearchIcon color="inherit" sx={{ display: 'block', color: 'text.secondary' }} />
            </Grid>
            <Grid size="grow"> {}
              <TextField
                fullWidth
                placeholder="Buscar por ID de incidente, severidad, o fecha..."
                slotProps={{
                  input: {
                    disableUnderline: true,
                    sx: { fontSize: 'default' },
                  },
                }}
                variant="standard"
              />
            </Grid>
            <Grid>
              <Button variant="contained" color="error" startIcon={<WarningAmberIcon />} sx={{ mr: 1 }}>
                Reportar Incidente
              </Button>
              <Tooltip title="Actualizar registros">
                <IconButton>
                  <RefreshIcon color="inherit" sx={{ display: 'block' }} />
                </IconButton>
              </Tooltip>
            </Grid>
          </Grid>
        </Toolbar>
      </AppBar>
      <Box sx={{ my: 10, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ color: 'text.secondary' }}>
          No se han registrado incidentes críticos en las últimas 24 horas.
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.disabled', mt: 1 }}>
          Los sistemas operan con normalidad según las métricas del CSIRT.
        </Typography>
      </Box>
    </Paper>
  );
}