"""Build the visual study with MCP for Blender 2.2.6 in a private Blender 4.5 process.

Launch with the Python interpreter from the verified bridge environment. The child
uses this file as its bootstrap. Nothing connects to the normal add-on listener.
"""
import argparse
import asyncio
from datetime import timedelta
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time

ADDON_HASH = "6c2917c157c26d7549adcbd480243db2154a9b06bc580664f090530c8ef3801f"


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def bootstrap():
    import bpy

    # Only the new process inherits this randomly allocated scratch directory.
    folder = Path(os.environ["CA_REFERENCE_SCRATCH"])
    require(folder.name.startswith("foundation-") and folder.is_absolute()
            and (folder / "child.pid").read_text() == str(os.getpid())
            and os.environ["BLENDER_USER_RESOURCES"] == str(folder / "profile")
            and "--factory-startup" in sys.argv and not bpy.data.filepath
            and bpy.app.version[:2] == (4, 5), "Expected clean isolated Blender 4.5")
    addon = Path(sys.argv[sys.argv.index("--") + 1])
    require(hashlib.sha256(addon.read_bytes()).hexdigest() == ADDON_HASH, "Unverified add-on")
    spec = importlib.util.spec_from_file_location("reference_addon", addon)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    # Supply the dispatcher's local flags without registering auto-start, account
    # or preference handlers. There is no library, generation or telemetry opt-in.
    for service in ("polyhaven", "hyper3d", "sketchfab", "polypizza", "hunyuan3d", "tripo", "meshy"):
        setattr(bpy.types.Scene, "blendermcp_use_" + service, bpy.props.BoolProperty(default=False))
    bpy.types.Scene.blendermcp_hunyuan3d_mode = bpy.props.StringProperty(default="")
    bpy.context.preferences.filepaths.use_auto_save_temporary_files = False
    bpy.context.preferences.filepaths.temporary_directory = str(folder / "tmp")
    window = bpy.context.window_manager.windows[0]
    startup = window.scene
    scene = bpy.data.scenes.new(folder.name)
    window.scene = scene
    bpy.data.scenes.remove(startup)
    server = module.BlenderMCPServer(host="127.0.0.1", port=0)
    server.start()
    host, port = server.socket.getsockname()
    require(server.running and host == "127.0.0.1" and port not in (0, 9876), "Unexpected listener")
    ready = folder / "pending.json"
    ready.write_text(json.dumps({"pid": os.getpid(), "port": port}), encoding="utf8")
    ready.rename(folder / "ready.json")
    deadline = time.monotonic() + 420

    def finish():
        if not (folder / "finish").exists() and time.monotonic() < deadline:
            return .4
        server.stop()
        if window.scene == scene and bpy.data.filepath in ("", str(folder / "out" / "west-portal.blend")):
            bpy.ops.wm.quit_blender()
        return None

    bpy.app.timers.register(finish, first_interval=.4)


async def build(process, folder, bridge):
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client

    ready = folder / "ready.json"
    for _ in range(240):
        if ready.exists() or process.poll() is not None:
            break
        await asyncio.sleep(.25)
    require(ready.exists() and process.poll() is None, "See scratch startup.log")
    info = json.loads(ready.read_text(encoding="utf8"))
    require(info["pid"] == process.pid and info["port"] not in (0, 9876), "Wrong process")
    port = str(info["port"])
    print("Scratch PID", process.pid, "port", port, flush=True)
    params = StdioServerParameters(
        command=str(bridge), args=["--host", "127.0.0.1", "--port", port], cwd=str(folder),
        env={"DISABLE_TELEMETRY": "true", "PYTHONUTF8": "1",
             "BLENDER_HOST": "127.0.0.1", "BLENDER_PORT": port})
    with (folder / "bridge.log").open("w", encoding="utf8") as log:
        async with stdio_client(params, errlog=log) as pipes:
            async with ClientSession(*pipes, read_timeout_seconds=timedelta(seconds=210)) as client:
                await client.initialize()

                async def call(name, args):
                    result = await client.call_tool(name, args)
                    require(not result.isError, "MCP failed at " + name)
                    return "\n".join(c.text for c in result.content if c.type == "text")

                status = json.loads(await call("get_addon_status", {}))
                require(status["up_to_date"] and status["blender_version"].startswith("4.5."), "Version mismatch")
                await call("get_scene_info", {"fields": ["settings"], "limit": 1})
                identity = await call("execute_blender_code", {
                    "code": "import bpy\nprint(bpy.context.scene.name,len(bpy.context.scene.objects),bool(bpy.data.filepath))"
                })
                require(folder.name + " 0 False" in identity and process.poll() is None, "Unexpected scene")
                source = Path(__file__).with_name("visual_foundation.py").read_text(encoding="utf8")
                code = (f"out_dir={str(folder / 'out')!r}\nscratch_id={folder.name!r}\n"
                        f"process_id={process.pid}\n" + source)
                result = await call("execute_blender_code", {"code": code})
                require("FOUNDATION_OK" in result, result[-450:])
                print(result.strip().splitlines()[-1])


def launch():
    from importlib.metadata import version
    require(version("mcp-for-blender") == "2.2.6", "Use the verified bridge Python environment")
    parser = argparse.ArgumentParser()
    parser.add_argument("--blender", type=Path, required=True)
    parser.add_argument("--addon", type=Path, required=True)
    parser.add_argument("--scratch-root", type=Path, required=True)
    args = parser.parse_args()
    bridge = Path(sys.executable).with_name("mcp-for-blender.exe" if os.name == "nt" else "mcp-for-blender")
    require(bridge.is_file() and args.blender.is_file() and args.addon.is_file(), "Missing executable or add-on")
    folder = Path(tempfile.mkdtemp(prefix="foundation-", dir=args.scratch_root.resolve()))
    print("Review directory", folder, flush=True)
    (folder / "tmp").mkdir()
    (folder / "profile").mkdir()
    env = os.environ.copy()
    env.update(CA_REFERENCE_SCRATCH=str(folder), BLENDER_USER_RESOURCES=str(folder / "profile"),
               TEMP=str(folder / "tmp"), TMP=str(folder / "tmp"), TMPDIR=str(folder / "tmp"),
               BLENDERMCP_NO_UPDATE_CHECK="1", DISABLE_TELEMETRY="true")
    for key in ("CONFIG", "SCRIPTS", "EXTENSIONS", "DATAFILES"):
        env["BLENDER_USER_" + key] = str(folder / "profile" / key.lower())
    startup = None
    if os.name == "nt":
        startup = subprocess.STARTUPINFO()
        startup.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        startup.wShowWindow = subprocess.SW_HIDE
    # The installed add-on requires Blender's GUI timer loop even when hidden.
    with (folder / "startup.log").open("wb") as log:
        child = subprocess.Popen([
            str(args.blender.resolve()), "--factory-startup", "--offline-mode", "--no-window-focus",
            "--disable-autoexec", "--python-exit-code", "3", "--python", str(Path(__file__).resolve()),
            "--", str(args.addon.resolve())], cwd=folder, env=env, startupinfo=startup,
            stdout=log, stderr=subprocess.STDOUT)
    try:
        (folder / "child.pid").write_text(str(child.pid))
        asyncio.run(build(child, folder, bridge))
    finally:
        (folder / "finish").touch(exist_ok=False)
        status = child.wait(timeout=30)
    require(status == 0, "Check the isolated instance's startup.log")


if __name__ == "__main__":
    if "bpy" in sys.modules:
        bootstrap()
    else:
        launch()
