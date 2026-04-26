const Axios = require("axios");
const topicData = require("./topicIdData");
const fs = require("fs");
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
  Table,
  TableRow,
  TableCell,
} = require("docx");

// 图片前缀
const IMG_BASE_URL = "https://www.borimooc.com/itmoocPic";
// 大写英文字母
const upperCaseLetters = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);
// word 文档数据
const contentList = [];


// 请求题目内容
function getTopicData(questionId, index) {
  // 以下部分具体参数需要自己前往 https://togogo.boricloud.net/student/stuQuestionTypeSelect?code=E520f0591595d75a8EF1aa78E6C3De05 网站登录后获取
  return new Promise((resolve, reject) => {
    Axios({
      url: `https://togogo.boricloud.net/student/getQuestById`,
      method: "post",
      data: {
        questionId,
        indexNum: index,
        code: "根据网站请求的内容来定义",
      },
      headers: {
        "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
        cookie:
          "根据网站请求的内容来定义",
        host: "togogo.boricloud.net",
        origin: "https://togogo.boricloud.net",
        referer:
          "根据网站的内容来定义",
        "user-agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
        "x-csrf-token": "根据网站的内容来定义",
      },
    })
      .then((res) => {
        // 返回内容格式：
        // {
        //     result: '1',
        //     message: {
        //         id: 172222,
        //         questionBankId: 207,
        //         type: 0,
        //         title: '如图所示，若在R1上执行命令ping10.1.1.2,则LSW1收到来自LSW2的VLAN10的数据帧是带标签的。',
        //         imageContent: '{"image":[{"name":"1728873397464","url":"/quetionContent/2025-12/32379_1766488431080.jpg","uploadSuccess":true}]}',
        //         label: '25.12.23',
        //         level: 2,
        //         options: '正确#options#错误',
        //         answer: 'A',
        //         description: '',
        //         createDate: 1766488431541,
        //         lastUpDate: 1766488431541,
        //         updateUserId: 32379
        //     }
        // }
        resolve(res.data);
      })
      .catch((err) => reject(err));
  });
}

// 请求图片
async function getImg(url, fileName, mkName) {
  return new Promise((resolve, reject) => {
    Axios({
      url: IMG_BASE_URL + url,
      method: "get",
      responseType: "arraybuffer",
    }).then((res) => {
      fs.writeFile(`./${mkName}/${fileName}`, res.data, "binary", (err) => {
        if (err) {
          console.log(`保存${fileName}图片时失败`);
          reject(false);
        } else {
          console.log(`保存${fileName}图片时成功`);
          resolve(true);
        }
      });
    });
  });
}

// 将数据写入文档
function createDocx() {
  // 创建 docx 对象
  const doc = new Document({
    sections: [
      {
        children: contentList,
      },
    ],
  });
  Packer.toBuffer(doc)
    .then((buffer) => {
      fs.appendFileSync("output.docx", buffer);
      console.log(`写入成功`);
      contentList.splice(0);
    })
    .catch((docxErr) => {
      console.log(`写入失败:`, docxErr);
    });
}

// 存储 word 对象
function cacheWordData({
  // 选项
  options,
  // 目录名
  mkName,
  // 选择题类型
  type,
  // 标题
  title,
  // 图片数据
  imgData,
  // 答案
  answer,
}) {
  // 选项列表
  const answerList = options.split("#options#");

  contentList.push(
    // 标题
    new Paragraph({
      children: [
        new TextRun({
          text: `${mkName}、[${0 == type ? "单选" : 1 == type ? "多选" : ""}题]${title}`,
          bold: true,
          size: 20,
        }),
      ],
    }),
    new Paragraph(""),
    // 图片
    ...imgData.map((item) => {
      const { url } = item;
      const imgResultArr = url.split("/");
      const imgName = imgResultArr[imgResultArr.length - 1];
      return new Paragraph({
        children: [
          new ImageRun({
            data: fs.readFileSync(`./${mkName}/${imgName}`),
            transformation: {
              width: 450,
              height: 280,
            },
          }),
        ],
      });
    }),
    new Paragraph(""),
    // 选项
    ...answerList.map((item, index) => {
      return new Paragraph({
        children: [
          new TextRun({
            text: `${upperCaseLetters[index]}、${item}`,
            size: 16,
          }),
        ],
      });
    }),
    new Paragraph(""),
    // 答案
    new Paragraph({
      children: [
        new TextRun({
          text: `正确答案：${answer}`,
          size: 16,
        }),
      ],
    }),
    new Paragraph(""),
    new Paragraph(""),
    new Paragraph(""),
    new Paragraph(""),
    new Paragraph(""),
  );
}

// 执行主函数
async function main(curIndex) {
  const mkName = 1 + curIndex + "";
  const curData = topicData[curIndex];
  // 判断数据是否请求到数组最后一项
  if (!curData) {
    console.log("采集结束");
    // 将文档写入文件
    createDocx();
    return;
  }
  // 限制时间最大 8 秒间隔
  const randomTime = Math.random() * 8000;
  // 为防止网站检测请求异常，强制间隔时间
  const time = randomTime < 2000 ? 2000 : randomTime;
  try {
    const res = await getTopicData(curData, curIndex);
    const { result, message = {} } = res;
    if ("1" === result) {
      const {
        // 问题类型，0: 单选， 1: 多选
        type,
        // 问题id,
        id,
        // 问题内容
        title,
        // 图片内容，字符串内容，使用 JSON.parse 可以解析出来，因为是个数组，可能有多张图片
        imageContent,
        // 提供的答案，#options# 分隔符可以分割出选项
        options,
        // 正确答案
        answer,
        // 描述
        description,
      } = message;
      // 创建目录,目录名称以序号定
      fs.mkdir(mkName, async (mkNameErr) => {
        if (mkNameErr) {
          console.log(`创建${mkName}目录失败`);
        } else {
          console.log(`创建${mkName}目录成功`);

          //  解构 imageContent
          const { image: imgData = [] } = JSON.parse(imageContent || "[]");
          if (imgData?.length > 0) {
            for (const item of imgData) {
              const { url } = item;
              const imgResultArr = url.split("/");
              const imgName = imgResultArr[imgResultArr.length - 1];
              // 请求图片，并将图片存入目录中，方便后续用于 word 文档中
              await getImg(url, imgName, mkName);
            }
          }

          // 定义要写入 word 的格式
          cacheWordData({
            options,
            mkName,
            type,
            title,
            imgData,
            answer,
          });

          // 执行下一次请求
          setTimeout(() => {
            main(++curIndex);
          }, time);
        }
      });
    }
  } catch (error) {
    console.log(`请求失败：`, error);
    console.log("提前结束");
    createDocx();
  }
}

// 根据传入序号，会自动遍历到数据的最后一项
main(0);
