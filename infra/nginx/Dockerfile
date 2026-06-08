FROM nginx:1.27-alpine
RUN rm -f /etc/nginx/conf.d/default.conf
COPY hrms.airaos.io.conf /etc/nginx/conf.d/hrms.airaos.io.conf
EXPOSE 80 443
CMD ["nginx", "-g", "daemon off;"]
