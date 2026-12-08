@echo off
title JudgePro - Iniciando
cd /d "%~dp0"

echo Iniciando JudgePro...
echo No cierres esta ventana mientras usas el programa.
echo Cuando termines, cierrala con la X.

REM Abre el navegador en 2 segundos
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8000/"

REM Servidor con PowerShell, sin Python, sin instalar nada
powershell -NoProfile -ExecutionPolicy Bypass -Command "$listener = New-Object System.Net.HttpListener; $listener.Prefixes.Add('http://localhost:8000/'); $listener.Start(); Write-Host 'JudgePro corriendo en http://localhost:8000/ - Cierra esta ventana para apagarlo'; while ($listener.IsListening) { $ctx = $listener.GetContext(); $url = $ctx.Request.Url.LocalPath; if ($url -eq '/') { $url = '/index.html' }; $path = Join-Path (Get-Location) ($url.TrimStart('/') -replace '/', '\'); if (Test-Path $path -PathType Leaf) { $bytes = [System.IO.File]::ReadAllBytes($path); $ext = [System.IO.Path]::GetExtension($path).ToLower(); $type = 'text/html'; if ($ext -eq '.css') { $type = 'text/css' } elseif ($ext -eq '.js') { $type = 'application/javascript' } elseif ($ext -eq '.png') { $type = 'image/png' } elseif ($ext -eq '.jpg') { $type = 'image/jpeg' }; $ctx.Response.ContentType = $type; $ctx.Response.OutputStream.Write($bytes,0,$bytes.Length) } else { $ctx.Response.StatusCode = 404 }; $ctx.Response.Close() }"

pause