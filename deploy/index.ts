import { Client } from "ssh2"; // 自动化部署
import chalk from "chalk"; // 控制台输出的语句
import ora from "ora"; // 命令行加载动画库
import { readdir, stat } from "node:fs/promises";
import { join, posix } from "node:path";

const spinner = ora("xxx系统正在自动部署...");
const server = {
  host: "192.168.1.x", // 服务器的IP地址
  port: 22, // 服务器端口，默认一般为22
  username: "root", // 用户名
  password: "xxxxx", // 密码
  path: "/data/test", // 项目部署的服务器目标位置
};

const LOCAL_DIR = "./dist";

/** 递归创建远端目录（目录已存在时忽略） */
function mkdirP(sftp: import("ssh2").SFTPWrapper, remoteDir: string): Promise<void> {
  const parts = remoteDir.split("/").filter(Boolean);
  let current = "";
  return parts.reduce<Promise<void>>(
    (prev, part) =>
      prev.then(
        () =>
          new Promise<void>((resolve, reject) => {
            current = `${current}/${part}`;
            sftp.mkdir(current, { mode: 0o755 }, (err) => {
              if (!err || (err as NodeJS.ErrnoException).code === "EEXIST") {
                resolve();
              } else {
                reject(err);
              }
            });
          }),
      ),
    Promise.resolve(),
  );
}

/** 递归上传本地目录到远端（等价 node-scp2 的 upload） */
async function uploadDir(
  sftp: import("ssh2").SFTPWrapper,
  localDir: string,
  remoteDir: string,
): Promise<void> {
  await mkdirP(sftp, remoteDir);
  const entries = await readdir(localDir);
  for (const entry of entries) {
    const localPath = join(localDir, entry);
    const remotePath = posix.join(remoteDir, entry);
    if ((await stat(localPath)).isDirectory()) {
      await uploadDir(sftp, localPath, remotePath);
    } else {
      await new Promise<void>((resolve, reject) => {
        sftp.fastPut(localPath, remotePath, (err) => (err ? reject(err) : resolve()));
      });
    }
  }
}

spinner.start();

const conn = new Client();
conn.on("ready", () => {
  conn.sftp(async (err, sftp) => {
    if (err) {
      spinner.stop();
      console.log(chalk.red("xxx系统自动化部署出现异常"), err);
      conn.end();
      return;
    }
    try {
      await uploadDir(sftp, LOCAL_DIR, server.path);
      spinner.stop();
      console.log(chalk.blue("xxx系统自动化部署完毕!"));
    } catch (uploadErr) {
      spinner.stop();
      console.log(chalk.red("xxx系统自动化部署出现异常"), uploadErr);
    } finally {
      conn.end();
    }
  });
});
conn.on("error", (err) => {
  spinner.stop();
  console.log(chalk.red("xxx系统自动化部署出现异常"), err);
});
conn.connect(server);
