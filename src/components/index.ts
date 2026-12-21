const modules: Record<
  string,
  {
    [key: string]: any;
  }
> = import.meta.glob("../components/*/*.vue");
export default {
  install(app) {
    Object.keys(modules).forEach((componentPath) => {
      // 获取遍历的当前组件实例对象
      let curComponent = modules[componentPath].default;
      // __name 由 Vue 编译器注入组件定义，无公开替代字段。
      // oxlint-disable-next-line eslint/no-underscore-dangle
      app.component(curComponent.__name, curComponent);
    });
  },
};
