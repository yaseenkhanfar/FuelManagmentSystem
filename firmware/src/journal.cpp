#include "journal.h"
#include <Preferences.h>
namespace { Preferences prefs; }
namespace Storage {
bool begin(){return prefs.begin("fuel",false);}
bool read(Journal& value){
  if(prefs.getBytesLength("session")==0) return false;
  if(prefs.getBytesLength("session")!=sizeof(value)) { strlcpy(value.id,"CORRUPT",sizeof(value.id)); return true; }
  prefs.getBytes("session",&value,sizeof(value));
  if(value.marker!=0xF0E12026) strlcpy(value.id,"CORRUPT",sizeof(value.id));
  return true;
}
bool write(const Journal& value){return prefs.putBytes("session",&value,sizeof(value))==sizeof(value);}
bool clear(){return prefs.remove("session");}
}
